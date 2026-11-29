const Shipment = require('../models/Shipment');
const Provider = require('../models/Provider');
const Vehicle = require('../models/Vehicle');
const Route = require('../models/Route');
const Customer = require('../models/Customer');
const ContactInquiry = require('../models/ContactInquiry');
const PlatformSettings = require('../models/PlatformSettings');
const { notifyAdmins, logActivity } = require('../utils/platformHelpers');

const getPublicStats = async (req, res, next) => {
  try {
    const [
      totalShipments,
      deliveredShipments,
      activeProviders,
      totalVehicles,
      totalRoutes,
      totalCustomers,
      settings,
    ] = await Promise.all([
      Shipment.countDocuments(),
      Shipment.countDocuments({ status: 'delivered' }),
      Provider.countDocuments({ status: 'approved' }),
      Vehicle.countDocuments({ status: 'active' }),
      Route.countDocuments({ status: 'active' }),
      Customer.countDocuments(),
      PlatformSettings.findOne({ key: 'global' }),
    ]);

    const onTimeRate =
      totalShipments > 0
        ? Math.round((deliveredShipments / Math.max(totalShipments, 1)) * 100)
        : 0;

    res.status(200).json({
      success: true,
      data: {
        totalShipments,
        deliveredShipments,
        activeProviders,
        totalVehicles,
        totalRoutes,
        totalCustomers,
        deliveryCompletionRate: onTimeRate,
        announcementBanner: settings?.announcementBanner || '',
        supportEmail: settings?.supportEmail || 'support@routeflow.io',
        supportPhone: settings?.supportPhone || '+91 800-555-0199',
      },
    });
  } catch (error) {
    next(error);
  }
};

const trackShipmentPublic = async (req, res, next) => {
  try {
    const rawId = String(req.params.trackingId || '').trim();
    if (!rawId) {
      return res.status(400).json({ success: false, message: 'Tracking ID is required' });
    }

    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const shipment = await Shipment.findOne({
      trackingId: { $regex: new RegExp(`^${escaped}$`, 'i') },
    })
      .populate('provider', 'companyName city state')
      .populate('route', 'name source destination distanceKm estimatedDurationHrs')
      .populate('vehicle', 'type brand model');

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: `No shipment found with tracking ID "${rawId}"`,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        trackingId: shipment.trackingId,
        status: shipment.status,
        providerStatus: shipment.providerStatus,
        serviceType: shipment.serviceType,
        packageType: shipment.packageType,
        weightKg: shipment.weightKg,
        pickupAddress: shipment.pickupAddress,
        deliveryAddress: shipment.deliveryAddress,
        currentLocation: shipment.currentLocation || '',
        scheduledDate: shipment.scheduledDate,
        estimatedDeliveryDate: shipment.estimatedDeliveryDate,
        deliveredDate: shipment.deliveredDate,
        createdAt: shipment.createdAt,
        provider: shipment.provider
          ? {
              companyName: shipment.provider.companyName,
              city: shipment.provider.city,
              state: shipment.provider.state,
            }
          : null,
        route: shipment.route
          ? {
              name: shipment.route.name,
              source: shipment.route.source,
              destination: shipment.route.destination,
              distanceKm: shipment.route.distanceKm,
              estimatedDurationHrs: shipment.route.estimatedDurationHrs,
            }
          : null,
        timeline: shipment.timeline || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

const getPublicProviders = async (req, res, next) => {
  try {
    const providers = await Provider.find({ status: 'approved', acceptingShipments: true })
      .select('companyName city state serviceAreas serviceTypes baseRatePerKg operatingHours description fleetCapacity')
      .sort({ companyName: 1 });

    res.status(200).json({ success: true, count: providers.length, data: providers });
  } catch (error) {
    next(error);
  }
};

const submitContactInquiry = async (req, res, next) => {
  try {
    const { name, email, phone, company, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, subject, and message are required',
      });
    }

    const inquiry = await ContactInquiry.create({
      name,
      email,
      phone,
      company,
      subject,
      message,
    });

    await notifyAdmins({
      title: 'New Contact Inquiry',
      message: `${inquiry.name} sent a message: "${inquiry.subject}"`,
      type: 'info',
      link: '/admin/reports',
    });

    await logActivity({
      actorName: inquiry.name,
      actorRole: 'visitor',
      action: 'contact_inquiry_submitted',
      entityType: 'ContactInquiry',
      entityId: inquiry._id,
      details: inquiry.subject,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for contacting RouteFlow. Our team will reach out shortly.',
      data: inquiry,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

module.exports = {
  getPublicStats,
  trackShipmentPublic,
  getPublicProviders,
  submitContactInquiry,
};
