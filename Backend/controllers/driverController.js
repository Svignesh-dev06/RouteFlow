const mongoose = require('mongoose');
const Driver = require('../models/Driver');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getAllDrivers = async (req, res, next) => {
  try {
    const filter = req.user.role === 'provider' ? { provider: req.provider._id } : {};
    const drivers = await Driver.find(filter)
      .populate('provider', 'companyName city')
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
    const driver = await Driver.findOne(filter).populate('provider', 'companyName');
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    res.status(200).json({ success: true, data: driver });
  } catch (error) {
    next(error);
  }
};

const createDriver = async (req, res, next) => {
  try {
    const { name, email, phone, licenseNumber, licenseExpiry, experience, availability, address, provider } = req.body;
    if (!name || !email || !phone || !licenseNumber || !licenseExpiry) {
      return res.status(400).json({
        success: false,
        message: 'name, email, phone, licenseNumber and licenseExpiry are required',
      });
    }
    const ownerProvider = req.user.role === 'provider' ? req.provider._id : provider || null;
    const driver = await Driver.create({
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
    const updateData = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updateData[field] = req.body[field] || (field === 'provider' ? null : req.body[field]);
    });
    if (!Object.keys(updateData).length) return res.status(400).json({ success: false, message: 'No valid fields to update' });

    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const driver = await Driver.findOneAndUpdate(filter, updateData, { new: true, runValidators: true });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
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
    res.status(200).json({ success: true, message: 'Driver deleted successfully', data: { id } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllDrivers, getDriverById, createDriver, updateDriver, deleteDriver };
