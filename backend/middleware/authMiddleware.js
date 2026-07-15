// Middleware = a function that runs BEFORE the actual route handler.
// This one checks: "Does this request have a valid login token?"
// If yes -> let it continue. If no -> block it with an error.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  // The frontend sends the token in the request header like this:
  // Authorization: Bearer <token>
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Extract just the token part (remove the word "Bearer")
      token = req.headers.authorization.split(' ')[1];

      // Verify the token is valid and not expired/tampered with
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Attach the logged-in user's info to the request object so that
      // any route using this middleware can access req.user
      req.user = await User.findById(decoded.id).select('-password');

      next(); // move on to the actual route handler
    } catch (error) {
      console.error(error.message);
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// This runs AFTER protect (so req.user is already set) and blocks the
// request unless the logged-in user's role is 'admin'. Used on routes
// that edit or delete data — employees can still view and add, just
// not modify or remove existing records.
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Only admins are allowed to perform this action' });
  }
};

module.exports = { protect, adminOnly };
