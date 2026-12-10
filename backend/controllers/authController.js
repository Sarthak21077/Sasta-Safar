const jwt = require('jsonwebtoken');
const User = require('../models/User');

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  avgRating: user.avgRating,
  ratingCount: user.ratingCount,
  isBlocked: user.isBlocked,
  emergencyContact: user.emergencyContact,
  safetyChecklist: user.safetyChecklist,
  createdAt: user.createdAt
});

exports.register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role } = req.body;

    if (!name || name.trim().length < 3) {
      return res.status(400).json({ message: 'Please enter your full name (at least 3 characters).' });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!phone || !/^[0-9]{10}$/.test(phone.trim())) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit phone number.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    // Support 'passenger' alias from original UI while storing 'traveller' per report schema
    let normalizedRole = 'traveller';
    if (role === 'driver') {
      normalizedRole = 'driver';
    } else if (role === 'traveller' || role === 'passenger' || !role) {
      normalizedRole = 'traveller';
    } else {
      return res.status(400).json({ message: 'Invalid role selected. Choose driver or traveller.' });
    }

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({ message: 'This email is already registered. Please login.' });
    }

    const existingPhone = await User.findOne({ phone: normalizedPhone });
    if (existingPhone) {
      return res.status(409).json({ message: 'This phone number is already registered. Please login.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role: normalizedRole
    });

    const token = signToken(user);

    res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const identifierRaw = req.body.identifier || req.body.email || '';
    const identifier = identifierRaw.trim();
    const { password } = req.body;

    if (!identifier) {
      return res.status(400).json({ message: 'Please enter your email or 10-digit mobile number.' });
    }
    if (!password) {
      return res.status(400).json({ message: 'Please enter your password.' });
    }

    const query = /^[0-9]{10}$/.test(identifier)
      ? { phone: identifier }
      : { email: identifier.toLowerCase() };

    const user = await User.findOne(query).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email/mobile or password.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email/mobile or password.' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: 'Your account has been blocked by an administrator.' });
    }

    const token = signToken(user);

    res.json({
      message: 'Login successful!',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, emergencyContact, safetyChecklist } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (name !== undefined) {
      if (name.trim().length < 3) {
        return res.status(400).json({ message: 'Full name must be at least 3 characters.' });
      }
      user.name = name.trim();
    }

    if (phone !== undefined && phone.trim() !== user.phone) {
      if (!/^[0-9]{10}$/.test(phone.trim())) {
        return res.status(400).json({ message: 'Phone number must be 10 digits.' });
      }
      const existingPhone = await User.findOne({ phone: phone.trim(), _id: { $ne: user._id } });
      if (existingPhone) {
        return res.status(409).json({ message: 'This phone number is already in use by another account.' });
      }
      user.phone = phone.trim();
    }

    if (emergencyContact !== undefined) {
      const ecName = (emergencyContact.name || '').trim();
      const ecPhone = (emergencyContact.phone || '').trim();
      const ecRelation = (emergencyContact.relation || 'Parent').trim();
      if (ecPhone && !/^[0-9]{10}$/.test(ecPhone)) {
        return res.status(400).json({ message: 'Emergency contact phone must be 10 digits.' });
      }
      user.emergencyContact = { name: ecName, phone: ecPhone, relation: ecRelation };
    }

    if (Array.isArray(safetyChecklist) && safetyChecklist.length === 6) {
      user.safetyChecklist = safetyChecklist.map(Boolean);
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully.',
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Please provide both current and new passwords.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};
