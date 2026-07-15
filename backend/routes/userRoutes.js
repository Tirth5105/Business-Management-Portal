const express = require('express');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const logActivity = require('../utils/logActivity');

const router = express.Router();

// @route   GET /api/users
// @desc    List every user account — powers the Team page. Admin only.
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find()
      .select('-password -otpCode -otpExpiry')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/users/:id/role
// @desc    Promote or demote a user between 'employee' and 'admin'.
//          Admin only — this is the ONLY way a user's role can change
//          after signup, since registration always defaults to employee.
router.put('/:id/role', protect, adminOnly, async (req, res) => {
  try {
    const { role } = req.body;

    if (!['admin', 'employee'].includes(role)) {
      return res.status(400).json({ message: 'Role must be either admin or employee' });
    }

    // Stop an admin from accidentally demoting themselves, which could
    // lock everyone out of admin access if they were the only one.
    if (req.params.id === req.user._id.toString() && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin access' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select('-password -otpCode -otpExpiry');

    if (!user) return res.status(404).json({ message: 'User not found' });

    await logActivity(
      req.user,
      'Team',
      'role-changed',
      `${role === 'admin' ? 'Promoted' : 'Demoted'} ${user.name} to ${role}`
    );

    res.json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
