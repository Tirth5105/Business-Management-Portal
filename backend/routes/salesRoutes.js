const express = require('express');
const Sale = require('../models/Sale');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const logActivity = require('../utils/logActivity');

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const sales = await Sale.find().sort({ date: -1 });
    res.json(sales);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const sale = await Sale.create(req.body);
    await logActivity(req.user, 'Sale', 'created', `Recorded sale: ${sale.itemName} (Qty ${sale.quantity})`);
    res.status(201).json(sale);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const sale = await Sale.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!sale) return res.status(404).json({ message: 'Sale not found' });
    await logActivity(req.user, 'Sale', 'updated', `Updated sale: ${sale.itemName}`);
    res.json(sale);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const sale = await Sale.findByIdAndDelete(req.params.id);
    if (!sale) return res.status(404).json({ message: 'Sale not found' });
    await logActivity(req.user, 'Sale', 'deleted', `Deleted sale: ${sale.itemName}`);
    res.json({ message: 'Sale deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
