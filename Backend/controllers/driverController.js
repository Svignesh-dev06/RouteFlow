const mongoose = require('mongoose');
const Driver = require('../models/Driver');
const User = require('../models/User');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getAllDrivers = async (req, res, next) => {
  try {
    const filter = req.user.role === 'provider' ? { provider: req.provider._id } : {};
    const drivers = await Driver.find(filter)
      .populate('provider', 'companyName city')
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: drivers.length, data: drivers });
  } catch (error) {
    next(error);
  }
};

const getDriverById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid driver ID' });
    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const driver = await Driver.findOne(filter).populate('provider', 'companyName').populate('user', 'name email');
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    res.status(200).json({ success: true, data: driver });
  } catch (error) {
    next(error);
  }
};

const createDriver = async (req, res, next) => {
  try {
    const { name, email, phone, licenseNumber, licenseExpiry, experience, availability, address, provider, portalPassword } = req.body;
    if (!name || !email || !phone || !licenseNumber || !licenseExpiry) {
      return res.status(400).json({
        success: false,
        message: 'name, email, phone, licenseNumber and licenseExpiry are required',
      });
    }
    if (portalPassword && String(portalPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'Driver portal password must be at least 6 characters' });
    }

    const ownerProvider = req.user.role === 'provider' ? req.provider._id : provider || null;
    const user = portalPassword
      ? await User.create({ name, email, phone, role: 'driver', password: portalPassword })
      : null;
    let driver;
    try {
      driver = await Driver.create({
        ...(user ? { user: user._id } : {}),
        provider: ownerProvider,
        name,
        email,
        phone,
        licenseNumber,
        licenseExpiry,
        experience,
        availability,
        address,
      });
    } catch (error) {
      if (user) await User.deleteOne({ _id: user._id });
      throw error;
    }
    res.status(201).json({ success: true, message: 'Driver created successfully', data: driver });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || 'field';
      return res.status(409).json({ success: false, message: `A driver with this ${field} already exists` });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const updateDriver = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid driver ID' });
    const allowed = ['name', 'email', 'phone', 'licenseNumber', 'licenseExpiry', 'experience', 'availability', 'address'];
    if (req.user.role === 'admin') allowed.push('provider');
    const { portalPassword } = req.body;
    if (portalPassword && String(portalPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'Driver portal password must be at least 6 characters' });
    }
    const updateData = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updateData[field] = req.body[field] || (field === 'provider' ? null : req.body[field]);
    });
    if (!Object.keys(updateData).length && !portalPassword) return res.status(400).json({ success: false, message: 'No valid fields to update' });

    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const driver = await Driver.findOne(filter);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    Object.assign(driver, updateData);
    await driver.validate();

    let user = driver.user ? await User.findById(driver.user) : null;
    if (driver.user && !user) {
      return res.status(409).json({ success: false, message: 'The driver portal account could not be found' });
    }
    if (!user && portalPassword) {
      user = await User.create({
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
        role: 'driver',
        password: portalPassword,
      });
      driver.user = user._id;
    } else if (user) {
      user.name = driver.name;
      user.email = driver.email;
      user.phone = driver.phone;
      if (portalPassword) user.password = portalPassword;
      await user.save();
    }

    await driver.save();
    res.status(200).json({ success: true, message: 'Driver updated successfully', data: driver });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'Duplicate license number or email' });
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const deleteDriver = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid driver ID' });
    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const driver = await Driver.findOneAndDelete(filter);
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    if (driver.user) await User.findByIdAndUpdate(driver.user, { isActive: false });
    res.status(200).json({ success: true, message: 'Driver deleted successfully', data: { id } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllDrivers, getDriverById, createDriver, updateDriver, deleteDriver };
