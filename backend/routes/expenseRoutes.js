const express = require('express');
const Expense = require('../models/Expense');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const logActivity = require('../utils/logActivity');

const router = express.Router();

// GET all expenses — both roles can see the full list (including other
// people's Pending ones), since this is about shared company spending,
// not private data. Only admins can act on them.
router.get('/', protect, async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST create a new expense.
// If an admin submits it, it's auto-approved — they already have approval
// authority, so there's no one else to approve it. If an employee submits
// it, it starts as Pending and needs an admin to approve or reject it
// before it counts toward Dashboard/P&L totals.
router.post('/', protect, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';

    const expense = await Expense.create({
      ...req.body,
      submittedBy: req.user._id,
      submittedByName: req.user.name,
      status: isAdmin ? 'Approved' : 'Pending',
      approvedBy: isAdmin ? req.user._id : null,
    });

    await logActivity(
      req.user,
      'Expense',
      'created',
      `Submitted expense: ${expense.description} (₹${expense.amount})${isAdmin ? ' — auto-approved' : ' — pending approval'}`
    );

    res.status(201).json(expense);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!expense) return res.status(404).json({ message: 'Expense not found' });
    await logActivity(req.user, 'Expense', 'updated', `Updated expense: ${expense.description}`);
    res.json(expense);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) return res.status(404).json({ message: 'Expense not found' });
    await logActivity(req.user, 'Expense', 'deleted', `Deleted expense: ${expense.description}`);
    res.json({ message: 'Expense deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/expenses/:id/approve
// @desc    Admin approves a Pending expense — only then does it count
//          toward Dashboard and P&L totals.
router.put('/:id/approve', protect, adminOnly, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(
      req.params.id,
      { status: 'Approved', approvedBy: req.user._id },
      { new: true }
    );
    if (!expense) return res.status(404).json({ message: 'Expense not found' });
    await logActivity(req.user, 'Expense', 'approved', `Approved expense: ${expense.description}`);
    res.json(expense);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route   PUT /api/expenses/:id/reject
// @desc    Admin rejects a Pending expense — it stays visible for the
//          record but never counts toward any totals.
router.put('/:id/reject', protect, adminOnly, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(
      req.params.id,
      { status: 'Rejected', approvedBy: req.user._id },
      { new: true }
    );
    if (!expense) return res.status(404).json({ message: 'Expense not found' });
    await logActivity(req.user, 'Expense', 'rejected', `Rejected expense: ${expense.description}`);
    res.json(expense);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
