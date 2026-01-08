// routes/inventory.js
const express = require('express');
const router = express.Router();
const Inventory = require('../models/Inventory');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Get all inventory items with filtering and search
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { category, size, color, search, sortBy, order } = req.query;
    
    let filter = {};
    
    if (category) filter.category = category;
    if (size) filter.size = size;
    if (color) filter.color = new RegExp(color, 'i');
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { supplier: new RegExp(search, 'i') }
      ];
    }

    let sortOptions = {};
    if (sortBy) {
      sortOptions[sortBy] = order === 'desc' ? -1 : 1;
    } else {
      sortOptions.createdAt = -1; // Default sort by newest
    }

    const items = await Inventory.find(filter).sort(sortOptions);
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching inventory', error: error.message });
  }
});

// Get dashboard statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const totalItems = await Inventory.countDocuments();
    const totalValue = await Inventory.aggregate([
      { $group: { _id: null, total: { $sum: { $multiply: ['$quantity', '$price'] } } } }
    ]);
    
    const lowStockItems = await Inventory.find({
      $expr: { $lte: ['$quantity', '$lowStockThreshold'] }
    }).limit(10);

    const recentAdditions = await Inventory.find()
      .sort({ createdAt: -1 })
      .limit(5);

    const categoryDistribution = await Inventory.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: '$quantity' } } }
    ]);

    res.json({
      totalItems,
      totalValue: totalValue[0]?.total || 0,
      lowStockItems,
      lowStockCount: lowStockItems.length,
      recentAdditions,
      categoryDistribution
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching statistics', error: error.message });
  }
});

// Get specific item by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching item', error: error.message });
  }
});

// Add new item (Admin only)
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, category, size, color, quantity, price, supplier, lowStockThreshold } = req.body;

    const newItem = new Inventory({
      name,
      category,
      size,
      color,
      quantity,
      price,
      supplier,
      lowStockThreshold: lowStockThreshold || 10
    });

    await newItem.save();
    res.status(201).json({ message: 'Item added successfully', item: newItem });
  } catch (error) {
    res.status(500).json({ message: 'Error adding item', error: error.message });
  }
});

// Update item (Admin only)
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, category, size, color, quantity, price, supplier, lowStockThreshold } = req.body;

    const item = await Inventory.findByIdAndUpdate(
      req.params.id,
      { name, category, size, color, quantity, price, supplier, lowStockThreshold, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    res.json({ message: 'Item updated successfully', item });
  } catch (error) {
    res.status(500).json({ message: 'Error updating item', error: error.message });
  }
});

// Delete item (Admin only)
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const item = await Inventory.findByIdAndDelete(req.params.id);
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting item', error: error.message });
  }
});

module.exports = router;