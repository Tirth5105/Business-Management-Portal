// This file's only job is to send the OTP email. We keep it separate so
// the auth route logic doesn't get cluttered with email-formatting details.

const nodemailer = require('nodemailer');

// A "transporter" is nodemailer's term for the connection that actually
// sends the email — here we're using Gmail's SMTP server. EMAIL_USER and
// EMAIL_APP_PASSWORD come from our .env file, never hardcoded.
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

const sendOTPEmail = async (toEmail, otp) => {
  await transporter.sendMail({
    from: `"Business Management Portal" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: 'Your Login Verification Code',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 420px; margin: auto; padding: 24px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color:#1f3864; margin-bottom: 4px;">Business Management Portal</h2>
        <p style="color: #444;">Your one-time login verification code is:</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color:#4f6bed; margin: 16px 0;">${otp}</p>
        <p style="color: #777; font-size: 13px;">This code expires in 10 minutes. If you did not attempt to log in, you can safely ignore this email.</p>
      </div>
    `,
  });
};

module.exports = sendOTPEmail;
