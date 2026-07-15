const express = require('express');
const Sale = require('../models/Sale');
const Expense = require('../models/Expense');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// @route   GET /api/pl?year=2026
// @desc    Returns month-by-month income, expenses, and net profit/loss
router.get('/', protect, async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();

    // Income by month (from Sales)
    const incomeAgg = await Sale.aggregate([
      { $match: { date: { $gte: new Date(`${year}-01-01`), $lte: new Date(`${year}-12-31`) } } },
      { $group: { _id: { $month: '$date' }, total: { $sum: '$amount' } } },
    ]);

    // Expenses by month — only Approved ones count toward the report.
    const expenseAgg = await Expense.aggregate([
      {
        $match: {
          status: 'Approved',
          date: { $gte: new Date(`${year}-01-01`), $lte: new Date(`${year}-12-31`) },
        },
      },
      { $group: { _id: { $month: '$date' }, total: { $sum: '$amount' } } },
    ]);

    // Merge income and expenses into one array, one entry per month
    const data = monthNames.map((name, index) => {
      const monthNum = index + 1;
      const income = incomeAgg.find((i) => i._id === monthNum)?.total || 0;
      const expense = expenseAgg.find((e) => e._id === monthNum)?.total || 0;
      return {
        month: name,
        income,
        expense,
        netProfitLoss: income - expense,
      };
    });

    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
