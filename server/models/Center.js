const mongoose = require('mongoose');

const centerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  city: { type: String, required: true },
  address: { type: String, required: true },
  facilities: [{ type: String }],
  totalCapacityPerSlot: { type: Number, required: true, default: 20 },
  isActive: { type: Boolean, default: true },
  imageUrl: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Center', centerSchema);
