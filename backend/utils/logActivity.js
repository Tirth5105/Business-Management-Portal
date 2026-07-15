// A single shared function for writing to the activity log. Every route
// that creates, edits, deletes, or approves something calls this right
// after the database operation succeeds — keeps the logging call
// identical everywhere instead of repeating ActivityLog.create() in
// a dozen different route files.

const ActivityLog = require('../models/ActivityLog');

const logActivity = async (user, module, action, description) => {
  try {
    await ActivityLog.create({
      user: user._id,
      userName: user.name,
      module,
      action,
      description,
    });
  } catch (error) {
    // If logging itself fails for some reason, we don't want that to
    // break the actual request the user was making — just note it
    // in the server console and move on.
    console.error('Failed to write activity log:', error.message);
  }
};

module.exports = logActivity;
