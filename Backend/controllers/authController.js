const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Provider = require('../models/Provider');
const Driver = require('../models/Driver');
const PlatformSettings = require('../models/PlatformSettings');
const { notifyAdmins, logActivity } = require('../utils/platformHelpers');
const { sendWelcomeEmail } = require('../utils/emailService');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || '',
  company: user.company || '',
  isActive: user.isActive !== false,
});

const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role = 'customer',
      phone = '',
      company = '',
      address = '',
      companyName = '',
      city = '',
      state = '',
      licenseNumber = '',
      serviceAreas,
      serviceTypes,
      description = '',
      baseRatePerKg,
    } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    }

    if (role === 'admin' || role === 'manager' || role === 'viewer') {
      return res.status(403).json({
        success: false,
        message: 'Public registration is only available for Customer and Logistics Provider accounts.',
      });
    }

    if (!['customer', 'provider'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }

    if (role === 'provider' && (!String(companyName || company).trim() || !String(phone).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Company name and business phone are required for provider registration',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    if (role === 'customer' && await Customer.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        success: false,
        message: 'This email cannot be registered automatically. Please contact support to verify the customer record.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      phone: String(phone || '').trim(),
      company: String(companyName || company || '').trim(),
    });

    let customer = null;
    let provider = null;

    if (role === 'customer') {
      const validPhone = /^[+]?[\d\s\-().]{7,20}$/.test(String(phone || '').trim())
        ? String(phone).trim()
        : '000-000-0000';
      try {
        customer = await Customer.create({
          user: user._id,
          name: user.name,
          email: normalizedEmail,
          phone: validPhone,
          company: String(company || '').trim(),
          address: String(address || '').trim(),
        });
      } catch (error) {
        if (error.code === 11000) {
          await User.deleteOne({ _id: user._id });
          return res.status(409).json({
            success: false,
            message: 'This email cannot be registered automatically. Please contact support to verify the customer record.',
          });
        }
        throw error;
      }

      await logActivity({
        actor: user,
        action: 'customer_registered',
        entityType: 'Customer',
        entityId: customer._id,
        details: `New customer ${user.name} registered`,
      });
    }

    if (role === 'provider') {
      const settings = await PlatformSettings.findOne({ key: 'global' });
      const initialStatus = settings && settings.requireProviderApproval === false ? 'approved' : 'pending';

      provider = await Provider.create({
        user: user._id,
        companyName: String(companyName || company).trim(),
        contactName: user.name,
        email: normalizedEmail,
        phone: String(phone).trim(),
        address: String(address || '').trim(),
        city: String(city || '').trim(),
        state: String(state || '').trim(),
        licenseNumber: String(licenseNumber || '').trim(),
        serviceAreas: Array.isArray(serviceAreas) && serviceAreas.length ? serviceAreas : ['Domestic'],
        serviceTypes: Array.isArray(serviceTypes) && serviceTypes.length ? serviceTypes : ['standard', 'express'],
        baseRatePerKg: baseRatePerKg ? Number(baseRatePerKg) : 45,
        description: String(description || '').trim(),
        status: initialStatus,
        approvedAt: initialStatus === 'approved' ? new Date() : null,
      });

      await notifyAdmins({
        title: 'New Provider Registration',
        message: `${provider.companyName} registered and is awaiting approval.`,
        type: 'warning',
        link: '/admin/providers',
      });

      await logActivity({
        actor: user,
        action: 'provider_registered',
        entityType: 'Provider',
        entityId: provider._id,
        details: `Provider ${provider.companyName} applied (${initialStatus})`,
      });
    }

    const token = generateToken(user._id);

    // Send welcome email (non-blocking)
    sendWelcomeEmail({
      to: user.email,
      name: user.name,
      role,
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message:
        role === 'provider'
          ? 'Provider registration submitted. Your account is pending admin approval.'
          : 'Registration successful',
      token,
      user: formatUser(user),
      customer,
      provider,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    if (!['customer', 'provider', 'driver', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Choose a valid workspace to sign in' });
    }
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Please contact support.' });
    }

    const roleMatches =
      role === 'admin' ? ['admin', 'manager'].includes(user.role) : user.role === role;
    if (!roleMatches) {
      return res.status(403).json({ success: false, message: 'This account does not have access to the selected workspace' });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    let provider = null;
    let customer = null;
    let driver = null;
    if (user.role === 'provider') {
      provider = await Provider.findOne({ user: user._id });
    } else if (user.role === 'customer') {
      customer = await Customer.findOne({ user: user._id });
    } else if (user.role === 'driver') {
      driver = await Driver.findOne({ user: user._id }).populate('provider', 'companyName');
      if (!driver) {
        return res.status(403).json({ success: false, message: 'Driver profile not found. Contact your provider.' });
      }
    }

    const token = generateToken(user._id);
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: formatUser(user),
      provider,
      customer,
      driver,
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: formatUser(req.user),
    provider: req.provider || null,
    customer: req.customer || null,
    driver: req.driver || null,
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, company } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name !== undefined && String(name).trim()) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (company !== undefined) user.company = String(company).trim();
    await user.save();

    if (user.role === 'customer' && req.customer) {
      if (name !== undefined && String(name).trim()) req.customer.name = String(name).trim();
      if (phone !== undefined && /^[+]?[\d\s\-().]{7,20}$/.test(String(phone).trim())) {
        req.customer.phone = String(phone).trim();
      }
      if (company !== undefined) req.customer.company = String(company).trim();
      await req.customer.save();
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password (min 6 characters) are required',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, updateProfile, changePassword };
