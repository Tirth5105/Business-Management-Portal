const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true, trim: true },
    date: { type: Date, default: Date.now },
    // Approval workflow: an employee's expense starts as Pending and only
    // counts toward Dashboard/P&L totals once an admin approves it. An
    // admin's own submission is approved automatically, since they already
    // have approval authority.
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    submittedByName: { type: String }, // snapshot, so this still reads fine even if the user is later removed
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
