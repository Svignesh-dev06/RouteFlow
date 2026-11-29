const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getAllVehicles = async (req, res, next) => {
  try {
    const filter = req.user.role === 'provider' ? { provider: req.provider._id } : {};
    const vehicles = await Vehicle.find(filter)
      .populate('provider', 'companyName city')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: vehicles.length, data: vehicles });
  } catch (error) {
    next(error);
  }
};

const getVehicleById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid vehicle ID' });
    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const vehicle = await Vehicle.findOne(filter).populate('provider', 'companyName');
    if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });
    res.status(200).json({ success: true, data: vehicle });
  } catch (error) {
    next(error);
  }
};

const createVehicle = async (req, res, next) => {
  try {
    const { registrationNumber, type, brand, model, year, capacityKg, status, fuelType, lastMaintenanceDate, provider } = req.body;
    if (!registrationNumber || !type || !brand || !model || !year || !capacityKg) {
      return res.status(400).json({
        success: false,
        message: 'registrationNumber, type, brand, model, year and capacityKg are required',
      });
    }
    const ownerProvider = req.user.role === 'provider' ? req.provider._id : provider || null;
    const vehicle = await Vehicle.create({
      provider: ownerProvider,
      registrationNumber,
      type,
      brand,
      model,
      year,
      capacityKg,
      status,
      fuelType,
      lastMaintenanceDate: lastMaintenanceDate || null,
    });
    res.status(201).json({ success: true, message: 'Vehicle created successfully', data: vehicle });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'Registration number already exists' });
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const updateVehicle = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid vehicle ID' });
    const allowed = ['registrationNumber', 'type', 'brand', 'model', 'year', 'capacityKg', 'status', 'fuelType', 'lastMaintenanceDate'];
    if (req.user.role === 'admin') allowed.push('provider');
    const updateData = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field] === '' && (field === 'lastMaintenanceDate' || field === 'provider') ? null : req.body[field];
      }
    });
    if (!Object.keys(updateData).length) return res.status(400).json({ success: false, message: 'No valid fields to update' });

    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const vehicle = await Vehicle.findOneAndUpdate(filter, updateData, { new: true, runValidators: true });
    if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });
    res.status(200).json({ success: true, message: 'Vehicle updated successfully', data: vehicle });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'Registration number already exists' });
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const deleteVehicle = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid vehicle ID' });
    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const vehicle = await Vehicle.findOneAndDelete(filter);
    if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });
    res.status(200).json({ success: true, message: 'Vehicle deleted successfully', data: { id } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle };
