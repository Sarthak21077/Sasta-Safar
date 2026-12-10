require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    await connectDB();

    const email = (process.env.ADMIN_EMAIL || 'admin@sastasafar.com').toLowerCase();
    const phone = process.env.ADMIN_PHONE || '9999999999';
    const name = process.env.ADMIN_NAME || 'Sasta Safar Admin';
    const password = process.env.ADMIN_PASSWORD || 'Admin@123';

    const existing = await User.findOne({ $or: [{ email }, { phone }] });
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        await existing.save();
        console.log(`Updated existing user (${existing.email}) to admin role.`);
      } else {
        console.log(`Admin user already exists: ${existing.email}`);
      }
    } else {
      await User.create({
        name,
        email,
        phone,
        password,
        role: 'admin'
      });
      console.log(`Admin user created successfully: ${email}`);
    }
  } catch (err) {
    console.error('Failed to seed admin user:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
