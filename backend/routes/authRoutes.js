const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const sendOTPEmail = require('../utils/sendEmail');

const router = express.Router();

// Emails listed here are automatically made admins — on signup, and again
// on every login as a safety net in case their role was ever changed by
// mistake. Nobody else can become admin except by being promoted by an
// existing admin from inside the app (see routes/userRoutes.js).
// This list comes ONLY from the .env file — never hardcoded here — since
// .env is git-ignored and this file is not.
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

// Small helper function to create a JWT for a given user id.
// The token basically says "this id is a logged-in user" and is signed
// with our secret key so it can't be faked.
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// Generates a random 6-digit numeric code as a string, e.g. "042817".
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Saves a fresh OTP on the user document and emails it to them.
// Reused by both the login route and the resend-otp route.
const issueOTP = async (user) => {
  const otp = generateOTP();
  user.otpCode = otp;
  user.otpExpiry = Date.now() + 10 * 60 * 1000; // valid for 10 minutes
  await user.save();
  await sendOTPEmail(user.email, otp);
};

// @route   POST /api/auth/register
// @desc    Step 1 of signup — creates the account, then emails an OTP to
//          whichever email the user typed, to prove they actually own it.
//          No token is issued yet; that happens in /verify-otp.
router.post('/register', async (req, res) => {
  try {
    // Note: role is intentionally NOT read from req.body. Letting the
    // client decide its own permission level would defeat the whole
    // point of role-based access, so every new signup starts as an
    // employee — except the designated admin email(s) above.
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please fill all fields' });
    }

    const initialRole = ADMIN_EMAILS.includes(email.toLowerCase()) ? 'admin' : 'employee';

    const existingUser = await User.findOne({ email });

    if (existingUser && existingUser.isVerified) {
      return res.status(400).json({ message: 'User already exists' });
    }

    let user;
    if (existingUser && !existingUser.isVerified) {
      // They started signing up before but never verified the OTP —
      // update their details and let them resume instead of blocking them.
      existingUser.name = name;
      existingUser.password = password; // pre-save hook re-hashes this
      existingUser.role = initialRole;
      user = existingUser;
      await user.save();
    } else {
      // The password gets hashed automatically by the pre('save') hook in User.js.
      user = await User.create({ name, email, password, role: initialRole });
    }

    await issueOTP(user);

    res.status(201).json({
      message: 'OTP sent to your email',
      email: user.email,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Step 1 of login — verify email + password, then email an OTP.
//          Does NOT return a token yet; that only happens after /verify-otp.
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      await issueOTP(user);
      res.json({
        message: 'OTP sent to your registered email',
        email: user.email,
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Step 2 of login — check the OTP the user entered. If correct
//          and not expired, THIS is what actually issues the JWT.
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid request' });
    }

    if (!user.otpCode || !user.otpExpiry) {
      return res.status(400).json({ message: 'No OTP was requested. Please login again.' });
    }

    if (Date.now() > user.otpExpiry) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP' });
    }

    // OTP was correct — clear it so it can't be reused, mark the email as
    // verified (relevant the first time, harmless after), then log them in.
    user.otpCode = null;
    user.otpExpiry = null;
    user.isVerified = true;

    // Safety net: if this email is a designated admin but somehow isn't
    // marked as one in the database yet (e.g. the account existed before
    // this feature was added), fix that now rather than requiring a
    // manual database edit.
    if (ADMIN_EMAILS.includes(user.email.toLowerCase()) && user.role !== 'admin') {
      user.role = 'admin';
    }

    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/auth/resend-otp
// @desc    Generates and emails a fresh OTP, in case the first one expired
//          or the user didn't receive it.
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid request' });
    }
    await issueOTP(user);
    res.json({ message: 'A new OTP has been sent to your email' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Step 1 of password reset — emails an OTP to the account's
//          registered address. Same OTP mechanism as login, just used
//          for a different purpose here.
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'No account found with this email' });
    }
    await issueOTP(user);
    res.json({ message: 'OTP sent to your email', email: user.email });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Step 2 of password reset — checks the OTP, and if correct,
//          sets the new password and logs the user straight in (they've
//          already proven ownership of the email, so no need to make
//          them log in again separately).
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid request' });
    }

    if (!user.otpCode || !user.otpExpiry) {
      return res.status(400).json({ message: 'No OTP was requested. Please try again.' });
    }

    if (Date.now() > user.otpExpiry) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP' });
    }

    user.password = newPassword; // pre-save hook in User.js re-hashes this
    user.otpCode = null;
    user.otpExpiry = null;
    user.isVerified = true;
    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get currently logged-in user's info (used to check if token is still valid)
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
