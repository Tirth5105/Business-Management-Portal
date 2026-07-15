const express = require('express');
const InventoryItem = require('../models/InventoryItem');
const Sale = require('../models/Sale');
const Supplier = require('../models/Supplier');
const Expense = require('../models/Expense');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/dashboard/summary
// @desc    Returns the 4 KPI card numbers in one go
router.get('/summary', protect, async (req, res) => {
  try {
    // aggregate() lets MongoDB do the math for us on the server side,
    // instead of pulling all documents and calculating in JS.

    // Total Inventory Value = sum of (quantity * unitPrice) for every item
    const inventoryAgg = await InventoryItem.aggregate([
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ['$quantity', '$unitPrice'] } },
        },
      },
    ]);

    // Total Sales = sum of all sale amounts
    const salesAgg = await Sale.aggregate([
      { $group: { _id: null, totalSales: { $sum: '$amount' } } },
    ]);

    // Outstanding Payments = sum of all suppliers' outstanding balances
    const supplierAgg = await Supplier.aggregate([
      { $group: { _id: null, totalOutstanding: { $sum: '$outstandingBalance' } } },
    ]);

    // Total Expenses — only counts expenses that have been Approved.
    // A Pending or Rejected expense shouldn't affect the business's
    // actual financial numbers.
    const expenseAgg = await Expense.aggregate([
      { $match: { status: 'Approved' } },
      { $group: { _id: null, totalExpenses: { $sum: '$amount' } } },
    ]);

    const totalInventoryValue = inventoryAgg[0]?.totalValue || 0;
    const totalSales = salesAgg[0]?.totalSales || 0;
    const outstandingPayments = supplierAgg[0]?.totalOutstanding || 0;
    const totalExpenses = expenseAgg[0]?.totalExpenses || 0;
    const netProfitLoss = totalSales - totalExpenses;

    res.json({
      totalInventoryValue,
      totalSales,
      outstandingPayments,
      netProfitLoss,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/dashboard/monthly-sales
// @desc    Returns sales grouped by month for the bar chart
router.get('/monthly-sales', protect, async (req, res) => {
  try {
    const result = await Sale.aggregate([
      {
        $group: {
          _id: { month: { $month: '$date' }, year: { $year: '$date' } },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const formatted = result.map((r) => ({
      month: monthNames[r._id.month - 1],
      total: r.total,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/dashboard/inventory-by-category
// @desc    Returns inventory count grouped by category for the pie chart
router.get('/inventory-by-category', protect, async (req, res) => {
  try {
    const result = await InventoryItem.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const formatted = result.map((r) => ({ category: r._id, count: r.count }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
