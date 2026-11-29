const mongoose = require('mongoose');
const Route = require('../models/Route');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const verifyOwnedFleet = async (providerId, driverId, vehicleId) => {
  if (driverId) {
    const d = await Driver.findOne({ _id: driverId, provider: providerId });
    if (!d) return 'Assigned driver does not belong to your fleet';
  }
  if (vehicleId) {
    const v = await Vehicle.findOne({ _id: vehicleId, provider: providerId });
    if (!v) return 'Assigned vehicle does not belong to your fleet';
  }
  return null;
};

const getAllRoutes = async (req, res, next) => {
  try {
    const filter = req.user.role === 'provider' ? { provider: req.provider._id } : {};
    const routes = await Route.find(filter)
      .populate('provider', 'companyName city')
      .populate('assignedDriver', 'name phone availability')
      .populate('assignedVehicle', 'registrationNumber type brand model')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: routes.length, data: routes });
  } catch (error) {
    next(error);
  }
};

const getRouteById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid route ID' });
    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const route = await Route.findOne(filter)
      .populate('provider', 'companyName')
      .populate('assignedDriver', 'name phone availability')
      .populate('assignedVehicle', 'registrationNumber type brand model');
    if (!route) return res.status(404).json({ success: false, message: 'Route not found' });
    res.status(200).json({ success: true, data: route });
  } catch (error) {
    next(error);
  }
};

const createRoute = async (req, res, next) => {
  try {
    const { name, source, destination, distanceKm, estimatedDurationHrs, estimatedCost, assignedDriver, assignedVehicle, status, notes, provider } = req.body;
    if (!name || !source || !destination || !distanceKm || !estimatedDurationHrs) {
      return res.status(400).json({
        success: false,
        message: 'name, source, destination, distanceKm and estimatedDurationHrs are required',
      });
    }

    const ownerProvider = req.user.role === 'provider' ? req.provider._id : provider || null;
    if (req.user.role === 'provider') {
      const fleetError = await verifyOwnedFleet(req.provider._id, assignedDriver, assignedVehicle);
      if (fleetError) return res.status(403).json({ success: false, message: fleetError });
    }

    const route = await Route.create({
      provider: ownerProvider,
      name,
      source,
      destination,
      distanceKm,
      estimatedDurationHrs,
      estimatedCost: estimatedCost || 0,
      assignedDriver: assignedDriver || null,
      assignedVehicle: assignedVehicle || null,
      status,
      notes,
    });
    const populated = await Route.findById(route._id)
      .populate('assignedDriver', 'name phone availability')
      .populate('assignedVehicle', 'registrationNumber type brand model');
    res.status(201).json({ success: true, message: 'Route created successfully', data: populated });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const updateRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid route ID' });
    const allowed = ['name', 'source', 'destination', 'distanceKm', 'estimatedDurationHrs', 'estimatedCost', 'assignedDriver', 'assignedVehicle', 'status', 'notes'];
    if (req.user.role === 'admin') allowed.push('provider');
    const updateData = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field] === '' && ['assignedDriver', 'assignedVehicle', 'provider'].includes(field) ? null : req.body[field];
      }
    });
    if (!Object.keys(updateData).length) return res.status(400).json({ success: false, message: 'No valid fields to update' });

    if (req.user.role === 'provider') {
      const fleetError = await verifyOwnedFleet(req.provider._id, updateData.assignedDriver, updateData.assignedVehicle);
      if (fleetError) return res.status(403).json({ success: false, message: fleetError });
    }

    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const route = await Route.findOneAndUpdate(filter, updateData, { new: true, runValidators: true })
      .populate('assignedDriver', 'name phone availability')
      .populate('assignedVehicle', 'registrationNumber type brand model');
    if (!route) return res.status(404).json({ success: false, message: 'Route not found' });
    res.status(200).json({ success: true, message: 'Route updated successfully', data: route });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const deleteRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid route ID' });
    const filter = req.user.role === 'provider' ? { _id: id, provider: req.provider._id } : { _id: id };
    const route = await Route.findOneAndDelete(filter);
    if (!route) return res.status(404).json({ success: false, message: 'Route not found' });
    res.status(200).json({ success: true, message: 'Route deleted successfully', data: { id } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllRoutes, getRouteById, createRoute, updateRoute, deleteRoute };
