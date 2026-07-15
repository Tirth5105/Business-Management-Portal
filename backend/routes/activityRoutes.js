const express = require('express');
const ActivityLog = require('../models/ActivityLog');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/activity
// @desc    Returns the most recent 200 activity entries, newest first.
//          Admin only — same reasoning as the Team page: this is an
//          oversight/accountability tool, not something every user needs.
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(200);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
