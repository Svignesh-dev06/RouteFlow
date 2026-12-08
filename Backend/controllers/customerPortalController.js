const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Shipment = require('../models/Shipment');
const Provider = require('../models/Provider');
const SavedAddress = require('../models/SavedAddress');
const SupportTicket = require('../models/SupportTicket');
const PlatformSettings = require('../models/PlatformSettings');
const User = require('../models/User');
const { createNotification, notifyAdmins, logActivity } = require('../utils/platformHelpers');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const ensureCustomerProfile = async (req) => {
  if (req.customer) return req.customer;
  const validPhone = /^[+]?[\d\s\-().]{7,20}$/.test(String(req.user.phone || '').trim())
    ? String(req.user.phone).trim()
    : '000-000-0000';
  let customer = await Customer.findOne({ user: req.user._id });
  if (!customer && await Customer.exists({ email: req.user.email })) {
    const error = new Error('A customer record with this email needs support verification before it can be linked.');
    error.statusCode = 409;
    throw error;
  }

  if (!customer) {
    customer = await Customer.create({
      user: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: validPhone,
      company: req.user.company || '',
    });
  }

  req.customer = customer;
  return customer;
};

const getServiceMultiplier = (serviceType, settings) => {
  const map = {
    standard: 1,
    express: settings?.expressMultiplier || 1.5,
    freight: settings?.freightMultiplier || 1.25,
    cold_chain: settings?.coldChainMultiplier || 1.8,
  };
  return map[serviceType] || 1;
};

const getCustomerDashboard = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);

    const [shipments, savedAddressesCount, openTicketsCount] = await Promise.all([
      Shipment.find({ customer: customer._id })
        .populate('provider', 'companyName city')
        .sort({ createdAt: -1 }),
      SavedAddress.countDocuments({ user: req.user._id }),
      SupportTicket.countDocuments({ user: req.user._id, status: { $in: ['open', 'in_progress'] } }),
    ]);

    const statusCounts = {
      pending: 0,
      accepted: 0,
      picked_up: 0,
      in_transit: 0,
      out_for_delivery: 0,
      delivered: 0,
      cancelled: 0,
      rejected: 0,
    };

    let totalSpent = 0;
    const monthBuckets = {};
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthBuckets[key] = {
        month: d.toLocaleString('en-US', { month: 'short' }),
        total: 0,
        delivered: 0,
      };
    }

    shipments.forEach((s) => {
      if (statusCounts[s.status] !== undefined) statusCounts[s.status] += 1;
      if (s.status !== 'cancelled' && s.status !== 'rejected') {
        totalSpent += Number(s.estimatedCost || 0);
      }
      const d = new Date(s.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthBuckets[key]) {
        monthBuckets[key].total += 1;
        if (s.status === 'delivered') monthBuckets[key].delivered += 1;
      }
    });

    const activeShipments =
      statusCounts.pending +
      statusCounts.accepted +
      statusCounts.picked_up +
      statusCounts.in_transit +
      statusCounts.out_for_delivery;

    res.status(200).json({
      success: true,
      data: {
        customer,
        kpis: {
          totalShipments: shipments.length,
          activeShipments,
          deliveredShipments: statusCounts.delivered,
          pendingShipments: statusCounts.pending,
          savedAddressesCount,
          openTicketsCount,
          totalSpent: Math.round(totalSpent),
        },
        statusBreakdown: statusCounts,
        monthlyTrend: Object.values(monthBuckets),
        recentShipments: shipments.slice(0, 6),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAvailableProviders = async (req, res, next) => {
  try {
    const [providers, settings] = await Promise.all([
      Provider.find({ status: 'approved', acceptingShipments: true })
        .select('companyName city state serviceAreas serviceTypes baseRatePerKg operatingHours description fleetCapacity')
        .sort({ companyName: 1 }),
      PlatformSettings.findOne({ key: 'global' }),
    ]);

    res.status(200).json({
      success: true,
      data: providers,
      pricing: {
        currency: settings?.currency || 'INR',
        standardRatePerKg: settings?.standardRatePerKg || 45,
        expressMultiplier: settings?.expressMultiplier || 1.5,
        freightMultiplier: settings?.freightMultiplier || 1.25,
        coldChainMultiplier: settings?.coldChainMultiplier || 1.8,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMyShipments = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    const { status, search } = req.query;

    const filter = { customer: customer._id };
    if (status) filter.status = status;
    if (search) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { trackingId: rx },
        { pickupAddress: rx },
        { deliveryAddress: rx },
        { description: rx },
      ];
    }

    const shipments = await Shipment.find(filter)
      .populate('provider', 'companyName phone city')
      .populate('driver', 'name phone')
      .populate('vehicle', 'registrationNumber type brand model')
      .populate('route', 'name source destination distanceKm estimatedDurationHrs')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: shipments.length, data: shipments });
  } catch (error) {
    next(error);
  }
};

const getMyShipmentById = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });

    const shipment = await Shipment.findOne({ _id: id, customer: customer._id })
      .populate('provider', 'companyName phone email city state')
      .populate('driver', 'name phone')
      .populate('vehicle', 'registrationNumber type brand model')
      .populate('route', 'name source destination distanceKm estimatedDurationHrs');

    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    res.status(200).json({ success: true, data: shipment });
  } catch (error) {
    next(error);
  }
};

const bookShipment = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    const {
      pickupAddress,
      deliveryAddress,
      pickupContactName = '',
      pickupContactPhone = '',
      deliveryContactName = '',
      deliveryContactPhone = '',
      providerId = null,
      serviceType = 'standard',
      packageType = 'parcel',
      dimensions = '',
      weightKg = 1,
      description = '',
      scheduledDate = null,
    } = req.body;

    if (!String(pickupAddress || '').trim() || !String(deliveryAddress || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Pickup address and delivery address are required',
      });
    }

    const weight = Math.max(Number(weightKg) || 1, 0.5);
    const settings = await PlatformSettings.findOne({ key: 'global' });

    let provider = null;
    if (providerId) {
      if (!isValidId(providerId)) {
        return res.status(400).json({ success: false, message: 'Invalid provider selected' });
      }
      provider = await Provider.findOne({ _id: providerId, status: 'approved', acceptingShipments: true });
      if (!provider) {
        return res.status(400).json({
          success: false,
          message: 'Selected logistics provider is unavailable or not approved',
        });
      }
    }

    const baseRate = provider?.baseRatePerKg || settings?.standardRatePerKg || 45;
    const multiplier = getServiceMultiplier(serviceType, settings);
    const estimatedCost = Math.round(weight * baseRate * multiplier);

    const scheduleDateObj = scheduledDate ? new Date(scheduledDate) : new Date();
    const etaDays = serviceType === 'express' ? 2 : serviceType === 'cold_chain' ? 2 : 4;
    const estimatedDeliveryDate = new Date(scheduleDateObj.getTime() + etaDays * 24 * 60 * 60 * 1000);

    const shipment = await Shipment.create({
      customer: customer._id,
      bookedBy: req.user._id,
      provider: provider ? provider._id : null,
      providerStatus: provider ? 'pending_approval' : 'unassigned',
      pickupAddress: String(pickupAddress).trim(),
      deliveryAddress: String(deliveryAddress).trim(),
      pickupContactName: String(pickupContactName || customer.name).trim(),
      pickupContactPhone: String(pickupContactPhone || customer.phone).trim(),
      deliveryContactName: String(deliveryContactName).trim(),
      deliveryContactPhone: String(deliveryContactPhone).trim(),
      serviceType,
      packageType,
      dimensions,
      weightKg: weight,
      estimatedCost,
      currentLocation: String(pickupAddress).trim(),
      description: String(description).trim(),
      scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
      estimatedDeliveryDate,
      status: 'pending',
      timeline: [
        {
          status: 'pending',
          title: 'Shipment Booked',
          note: provider
            ? `Booking submitted to ${provider.companyName} for acceptance`
            : 'Booking submitted to RouteFlow open carrier network',
          location: String(pickupAddress).trim(),
          actorRole: 'customer',
          timestamp: new Date(),
        },
      ],
    });

    const populated = await Shipment.findById(shipment._id)
      .populate('provider', 'companyName city phone')
      .populate('customer', 'name email phone');

    if (provider) {
      await createNotification({
        user: provider.user,
        title: 'New Shipment Request',
        message: `New ${serviceType} shipment (${shipment.trackingId}) from ${customer.name}.`,
        type: 'info',
        link: '/provider/requests',
      });
    } else {
      await notifyAdmins({
        title: 'New Open Shipment Booked',
        message: `Shipment ${shipment.trackingId} booked without a designated provider.`,
        type: 'info',
        link: '/admin/shipments',
      });
    }

    await logActivity({
      actor: req.user,
      action: 'shipment_booked',
      entityType: 'Shipment',
      entityId: shipment._id,
      details: `${shipment.trackingId} booked (${weight} kg, ${serviceType})`,
    });

    res.status(201).json({
      success: true,
      message: 'Shipment booked successfully',
      data: populated,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const cancelMyShipment = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });

    const shipment = await Shipment.findOne({ _id: id, customer: customer._id }).populate('provider', 'user companyName');
    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });

    if (!['pending', 'accepted'].includes(shipment.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only pending or accepted shipments before pickup can be cancelled',
      });
    }

    shipment.status = 'cancelled';
    shipment.timeline.push({
      status: 'cancelled',
      title: 'Cancelled by Customer',
      note: req.body?.reason ? String(req.body.reason).trim() : 'Customer cancelled booking',
      location: shipment.currentLocation || shipment.pickupAddress,
      actorRole: 'customer',
      timestamp: new Date(),
    });
    await shipment.save();

    if (shipment.provider?.user) {
      await createNotification({
        user: shipment.provider.user,
        title: 'Shipment Cancelled',
        message: `Customer cancelled shipment ${shipment.trackingId}.`,
        type: 'warning',
        link: '/provider/shipments',
      });
    }

    res.status(200).json({ success: true, message: 'Shipment cancelled', data: shipment });
  } catch (error) {
    next(error);
  }
};

// ── Saved Addresses ──────────────────────────────────────────
const getMyAddresses = async (req, res, next) => {
  try {
    const addresses = await SavedAddress.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
    res.status(200).json({ success: true, data: addresses });
  } catch (error) {
    next(error);
  }
};

const createMyAddress = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    const { label, contactName, phone, addressLine, city, state, postalCode, country, isDefault } = req.body;
    if (!label || !contactName || !phone || !addressLine || !city) {
      return res.status(400).json({
        success: false,
        message: 'Label, contact name, phone, street address, and city are required',
      });
    }

    if (isDefault) {
      await SavedAddress.updateMany({ user: req.user._id }, { isDefault: false });
    }

    const address = await SavedAddress.create({
      user: req.user._id,
      customer: customer._id,
      label,
      contactName,
      phone,
      addressLine,
      city,
      state,
      postalCode,
      country,
      isDefault: !!isDefault,
    });

    res.status(201).json({ success: true, message: 'Address saved', data: address });
  } catch (error) {
    next(error);
  }
};

const updateMyAddress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid address ID' });

    const existing = await SavedAddress.findOne({ _id: id, user: req.user._id });
    if (!existing) return res.status(404).json({ success: false, message: 'Address not found' });

    if (req.body.isDefault) {
      await SavedAddress.updateMany({ user: req.user._id }, { isDefault: false });
    }

    const allowed = ['label', 'contactName', 'phone', 'addressLine', 'city', 'state', 'postalCode', 'country', 'isDefault'];
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) existing[f] = req.body[f];
    });
    await existing.save();

    res.status(200).json({ success: true, message: 'Address updated', data: existing });
  } catch (error) {
    next(error);
  }
};

const deleteMyAddress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid address ID' });

    const deleted = await SavedAddress.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Address not found' });

    res.status(200).json({ success: true, message: 'Address deleted', data: { id } });
  } catch (error) {
    next(error);
  }
};

// ── Customer Profile ─────────────────────────────────────────
const getMyProfile = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    res.status(200).json({
      success: true,
      data: {
        user: {
          _id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          phone: req.user.phone || customer.phone,
          company: req.user.company || customer.company,
        },
        customer,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    const { name, phone, company, address } = req.body;

    if (name !== undefined && String(name).trim()) {
      customer.name = String(name).trim();
      await User.findByIdAndUpdate(req.user._id, { name: customer.name });
    }
    if (phone !== undefined && String(phone).trim()) {
      customer.phone = String(phone).trim();
      await User.findByIdAndUpdate(req.user._id, { phone: customer.phone });
    }
    if (company !== undefined) {
      customer.company = String(company).trim();
      await User.findByIdAndUpdate(req.user._id, { company: customer.company });
    }
    if (address !== undefined) {
      customer.address = String(address).trim();
    }

    await customer.save();
    const updatedUser = await User.findById(req.user._id).select('-password');

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: updatedUser, customer },
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

// ── Customer Support Tickets ─────────────────────────────────
const getMyTickets = async (req, res, next) => {
  try {
    const tickets = await SupportTicket.find({ user: req.user._id })
      .populate('shipment', 'trackingId status')
      .sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: tickets });
  } catch (error) {
    next(error);
  }
};

const createMyTicket = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    const { subject, category = 'general', priority = 'medium', shipmentId = null, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'Subject and initial message are required' });
    }

    let shipment = null;
    if (shipmentId) {
      if (!isValidId(shipmentId)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });
      shipment = await Shipment.findOne({ _id: shipmentId, customer: customer._id });
      if (!shipment) return res.status(404).json({ success: false, message: 'Referenced shipment not found' });
    }

    const ticket = await SupportTicket.create({
      user: req.user._id,
      customer: customer._id,
      shipment: shipment ? shipment._id : null,
      subject: String(subject).trim(),
      category,
      priority,
      messages: [
        {
          sender: req.user._id,
          senderName: req.user.name,
          senderRole: 'customer',
          text: String(message).trim(),
        },
      ],
    });

    await notifyAdmins({
      title: 'New Support Ticket',
      message: `${req.user.name} opened ticket ${ticket.ticketNumber}: ${ticket.subject}`,
      type: 'info',
      link: '/admin/reports',
    });

    res.status(201).json({ success: true, message: 'Support ticket created', data: ticket });
  } catch (error) {
    next(error);
  }
};

const replyToMyTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid ticket ID' });
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Reply message is required' });
    }

    const ticket = await SupportTicket.findOne({ _id: id, user: req.user._id });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

    ticket.messages.push({
      sender: req.user._id,
      senderName: req.user.name,
      senderRole: 'customer',
      text: String(message).trim(),
    });
    if (ticket.status === 'resolved' || ticket.status === 'closed') {
      ticket.status = 'open';
    }
    await ticket.save();

    res.status(200).json({ success: true, message: 'Reply added', data: ticket });
  } catch (error) {
    next(error);
  }
};

// ── Customer Profile Image Upload ──────────────────────────────
const uploadCustomerProfileImage = async (req, res, next) => {
  try {
    const customer = await ensureCustomerProfile(req);
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    // Convert buffer to base64 data URL
    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

    customer.profileImage = dataUrl;
    await customer.save();

    res.status(200).json({
      success: true,
      message: 'Profile image uploaded successfully',
      data: { profileImage: customer.profileImage },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCustomerDashboard,
  getAvailableProviders,
  getMyShipments,
  getMyShipmentById,
  bookShipment,
  cancelMyShipment,
  getMyAddresses,
  createMyAddress,
  updateMyAddress,
  deleteMyAddress,
  getMyProfile,
  updateMyProfile,
  uploadCustomerProfileImage,
  getMyTickets,
  createMyTicket,
  replyToMyTicket,
};
