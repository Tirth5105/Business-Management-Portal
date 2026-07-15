const express = require('express');
const Supplier = require('../models/Supplier');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const logActivity = require('../utils/logActivity');

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ createdAt: -1 });
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const supplier = await Supplier.create(req.body);
    await logActivity(req.user, 'Supplier', 'created', `Added supplier: ${supplier.supplierName}`);
    res.status(201).json(supplier);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
    await logActivity(req.user, 'Supplier', 'updated', `Updated supplier: ${supplier.supplierName}`);
    res.json(supplier);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
    await logActivity(req.user, 'Supplier', 'deleted', `Deleted supplier: ${supplier.supplierName}`);
    res.json({ message: 'Supplier deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
