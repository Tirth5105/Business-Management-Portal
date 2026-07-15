const express = require('express');
const InventoryItem = require('../models/InventoryItem');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const logActivity = require('../utils/logActivity');

const router = express.Router();

// Every route below uses `protect` — meaning you MUST be logged in
// (send a valid token) to access any of these.

// GET all inventory items
router.get('/', protect, async (req, res) => {
  try {
    const items = await InventoryItem.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST create a new inventory item
router.post('/', protect, async (req, res) => {
  try {
    const item = await InventoryItem.create(req.body);
    await logActivity(req.user, 'Inventory', 'created', `Added inventory item: ${item.productName}`);
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT update an existing item by its id
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true, // return the updated document, not the old one
      runValidators: true,
    });
    if (!item) return res.status(404).json({ message: 'Item not found' });
    await logActivity(req.user, 'Inventory', 'updated', `Updated inventory item: ${item.productName}`);
    res.json(item);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE remove an item by its id
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const item = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    await logActivity(req.user, 'Inventory', 'deleted', `Deleted inventory item: ${item.productName}`);
    res.json({ message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
