const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');

/**
 * Secure CLI admin provisioning script.
 * Usage:
 *   node scripts/seedAdmin.js <email> <password> [name]
 *   or set ADMIN_EMAIL and ADMIN_PASSWORD in environment variables.
 */
(async () => {
  try {
    const email = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.argv[3] || process.env.ADMIN_PASSWORD || '';
    const name = (process.argv[4] || process.env.ADMIN_NAME || 'Platform Administrator').trim();

    if (!email || !password || password.length < 6) {
      console.error('Usage: node scripts/seedAdmin.js <email> <password(min 6 chars)> [name]');
      process.exit(1);
    }

    await connectDB();

    let user = await User.findOne({ email }).select('+password');
    if (user) {
      user.role = 'admin';
      user.name = name || user.name;
      user.password = password;
      user.isActive = true;
      await user.save();
      console.log(`Existing user promoted/updated as admin: ${user.email}`);
    } else {
      user = await User.create({ name, email, password, role: 'admin', isActive: true });
      console.log(`Admin account created: ${user.email}`);
    }
    process.exit(0);
  } catch (err) {
    console.error('Failed to seed admin:', err.message);
    process.exit(1);
  }
})();
