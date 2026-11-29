const mongoose = require('mongoose');
const Shipment = require('../models/Shipment');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getAllShipments = async (req, res, next) => {
  try {
    const shipments = await Shipment.find()
      .populate('customer', 'name email phone company')
      .populate('provider', 'companyName city')
      .populate('driver', 'name phone')
      .populate('vehicle', 'registrationNumber type')
      .populate('route', 'name source destination')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: shipments.length, data: shipments });
  } catch (error) {
    next(error);
  }
};

const getShipmentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });
    const shipment = await Shipment.findById(id)
      .populate('customer', 'name email phone company')
      .populate('provider', 'companyName city phone')
      .populate('driver', 'name phone licenseNumber')
      .populate('vehicle', 'registrationNumber type brand model')
      .populate('route', 'name source destination distanceKm estimatedDurationHrs');
    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });
    res.status(200).json({ success: true, data: shipment });
  } catch (error) {
    next(error);
  }
};

const createShipment = async (req, res, next) => {
  try {
    const { customer, provider, pickupAddress, deliveryAddress, route, driver, vehicle, weightKg, serviceType, estimatedCost, description, scheduledDate } = req.body;
    if (!customer || !pickupAddress || !deliveryAddress) {
      return res.status(400).json({ success: false, message: 'customer, pickupAddress and deliveryAddress are required' });
    }
    const shipment = await Shipment.create({
      customer,
      provider: provider || null,
      providerStatus: provider ? 'accepted' : 'unassigned',
      pickupAddress,
      deliveryAddress,
      route: route || null,
      driver: driver || null,
      vehicle: vehicle || null,
      weightKg: weightKg || 0,
      serviceType: serviceType || 'standard',
      estimatedCost: estimatedCost || 0,
      description,
      scheduledDate: scheduledDate || null,
      currentLocation: pickupAddress,
    });
    const populated = await shipment.populate('customer', 'name email');
    res.status(201).json({ success: true, message: 'Shipment created successfully', data: populated });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A shipment with this tracking ID already exists' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const updateShipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });
    const existing = await Shipment.findById(id);
    if (!existing) return res.status(404).json({ success: false, message: 'Shipment not found' });

    const allowed = ['status', 'provider', 'driver', 'vehicle', 'route', 'pickupAddress', 'deliveryAddress', 'weightKg', 'serviceType', 'estimatedCost', 'currentLocation', 'description', 'scheduledDate', 'deliveredDate'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        existing[field] = req.body[field] === '' && ['provider', 'driver', 'vehicle', 'route', 'scheduledDate', 'deliveredDate'].includes(field)
          ? null
          : req.body[field];
      }
    });

    if (req.body.status === 'delivered' && !existing.deliveredDate) {
      existing.deliveredDate = new Date();
    }
    if (req.body.status) {
      existing.timeline.push({
        status: existing.status,
        title: `Status updated to ${existing.status.replace(/_/g, ' ')}`,
        note: req.body.note || 'Updated by administrator',
        location: existing.currentLocation || existing.pickupAddress,
        actorRole: req.user?.role || 'admin',
        timestamp: new Date(),
      });
    }

    await existing.save();
    const populated = await Shipment.findById(existing._id)
      .populate('customer', 'name email')
      .populate('provider', 'companyName')
      .populate('driver', 'name phone')
      .populate('vehicle', 'registrationNumber type');
    res.status(200).json({ success: true, message: 'Shipment updated successfully', data: populated });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const deleteShipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });
    const shipment = await Shipment.findByIdAndDelete(id);
    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });
    res.status(200).json({ success: true, message: 'Shipment deleted successfully', data: { id } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllShipments, getShipmentById, createShipment, updateShipment, deleteShipment };
