const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Snapshot of the user's name at the time of the action — so the log
    // still reads correctly even if that user account is ever deleted.
    userName: { type: String, required: true },
    module: { type: String, required: true }, // 'Inventory' | 'Supplier' | 'Sale' | 'Expense' | 'Team'
    action: { type: String, required: true }, // 'created' | 'updated' | 'deleted' | 'approved' | 'rejected' | 'role-changed'
    description: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
