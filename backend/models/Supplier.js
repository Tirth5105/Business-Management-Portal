const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    supplierName: { type: String, required: true },
    contactPerson: { type: String },
    phone: { type: String },
    email: { type: String },
    paymentTerms: { type: String },
    outstandingBalance: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Supplier', supplierSchema);
