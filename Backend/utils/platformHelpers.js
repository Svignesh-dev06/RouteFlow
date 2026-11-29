const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');

const createNotification = async ({ user, title, message, type = 'info', link = '' }) => {
  if (!user) return null;
  try {
    return await Notification.create({ user, title, message, type, link });
  } catch {
    return null;
  }
};

const notifyAdmins = async ({ title, message, type = 'info', link = '' }) => {
  try {
    const admins = await User.find({ role: 'admin', isActive: { $ne: false } }).select('_id');
    if (!admins.length) return;
    await Notification.insertMany(
      admins.map((a) => ({ user: a._id, title, message, type, link }))
    );
  } catch {
    // Non-blocking notification failure
  }
};

const logActivity = async ({ actor, actorName, actorRole, action, entityType = '', entityId = '', details = '' }) => {
  try {
    await ActivityLog.create({
      actor: actor?._id || actor || null,
      actorName: actorName || actor?.name || 'System',
      actorRole: actorRole || actor?.role || 'system',
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      details,
    });
  } catch {
    // Non-blocking log failure
  }
};

module.exports = { createNotification, notifyAdmins, logActivity };
