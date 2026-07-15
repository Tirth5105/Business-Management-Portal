// A Mongoose "model" is basically a blueprint for a document in MongoDB.
// This one defines what fields a User document has.

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // no two users can have the same email
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    // These two fields temporarily hold the login OTP and when it expires.
    // They stay empty/null except for the short window between "password
    // verified" and "OTP verified" during login.
    otpCode: {
      type: String,
      default: null,
    },
    otpExpiry: {
      type: Date,
      default: null,
    },
    // Set to true the first time this user successfully verifies an OTP —
    // either right after signing up, or on their very first login.
    isVerified: {
      type: Boolean,
      default: false,
    },
    // Controls what a user is allowed to do beyond viewing and adding data.
    // Admins can edit and delete records; employees cannot.
    role: {
      type: String,
      enum: ['admin', 'employee'],
      default: 'employee',
    },
  },
  {
    timestamps: true, // automatically adds createdAt and updatedAt fields
  }
);

// This is a "pre-save hook" — it runs automatically right before a user
// document is saved to the database. We use it to hash the password so
// we NEVER store plain text passwords.
userSchema.pre('save', async function (next) {
  // If the password field hasn't changed, skip re-hashing it
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// This adds a custom method on every user document so we can easily check
// if a plain text password (entered at login) matches the hashed one stored.
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
