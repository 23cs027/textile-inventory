// models/Inventory.js
const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Item name is required'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['Men\'s', 'Women\'s', 'Kids', 'Unisex'],
    default: 'Unisex'
  },
  size: {
    type: String,
    required: [true, 'Size is required'],
    enum: ['XS', 'Small', 'Medium', 'Large', 'XL', 'XXL', 'XXXL', 'Free Size'],
    default: 'Medium'
  },
  color: {
    type: String,
    required: [true, 'Color is required'],
    trim: true
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0, 'Quantity cannot be negative'],
    default: 0
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  supplier: {
    type: String,
    required: [true, 'Supplier name is required'],
    trim: true
  },
  lowStockThreshold: {
    type: Number,
    default: 10
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
inventorySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual property to check if item is low on stock
inventorySchema.virtual('isLowStock').get(function() {
  return this.quantity <= this.lowStockThreshold;
});

// Ensure virtuals are included in JSON
inventorySchema.set('toJSON', { virtuals: true });
inventorySchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Inventory', inventorySchema);