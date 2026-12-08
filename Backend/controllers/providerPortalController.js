const mongoose = require('mongoose');
const Provider = require('../models/Provider');
const Shipment = require('../models/Shipment');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const Route = require('../models/Route');
const Customer = require('../models/Customer');
const User = require('../models/User');
const { createNotification, logActivity } = require('../utils/platformHelpers');
const { sendShipmentAcceptedEmail, sendShipmentDeliveredEmail } = require('../utils/emailService');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getProviderProfile = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) return res.status(404).json({ success: false, message: 'Provider profile not found' });
    res.status(200).json({ success: true, data: provider });
  } catch (error) {
    next(error);
  }
};

const updateProviderProfile = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) return res.status(404).json({ success: false, message: 'Provider profile not found' });

    const allowed = [
      'companyName',
      'contactName',
      'phone',
      'address',
      'city',
      'state',
      'licenseNumber',
      'taxId',
      'serviceAreas',
      'serviceTypes',
      'baseRatePerKg',
      'fleetCapacity',
      'operatingHours',
      'description',
      'acceptingShipments',
    ];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) provider[field] = req.body[field];
    });
    await provider.save();

    if (req.body.contactName) {
      await User.findByIdAndUpdate(req.user._id, {
        name: req.body.contactName,
        company: provider.companyName,
        phone: provider.phone,
      });
    }

    res.status(200).json({ success: true, message: 'Provider profile updated', data: provider });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    next(error);
  }
};

const getProviderDashboard = async (req, res, next) => {
  try {
    const providerId = req.provider._id;
    const [shipments, drivers, vehicles, routes, openRequestsCount] = await Promise.all([
      Shipment.find({ provider: providerId })
        .populate('customer', 'name company phone')
        .populate('driver', 'name')
        .populate('vehicle', 'registrationNumber')
        .sort({ createdAt: -1 }),
      Driver.find({ provider: providerId }),
      Vehicle.find({ provider: providerId }),
      Route.find({ provider: providerId }),
      Shipment.countDocuments({
        $or: [
          { provider: providerId, providerStatus: 'pending_approval', status: 'pending' },
          { provider: null, status: 'pending' },
        ],
      }),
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
    let estimatedRevenue = 0;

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
      if (['accepted', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'].includes(s.status)) {
        estimatedRevenue += Number(s.estimatedCost || 0);
      }
      const d = new Date(s.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthBuckets[key]) {
        monthBuckets[key].total += 1;
        if (s.status === 'delivered') monthBuckets[key].delivered += 1;
      }
    });

    const activeShipments =
      statusCounts.accepted + statusCounts.picked_up + statusCounts.in_transit + statusCounts.out_for_delivery;
    const completedOrCancelled = statusCounts.delivered + statusCounts.cancelled;
    const deliverySuccessRate =
      completedOrCancelled > 0 ? Math.round((statusCounts.delivered / completedOrCancelled) * 100) : 100;

    res.status(200).json({
      success: true,
      data: {
        provider: req.provider,
        kpis: {
          pendingRequests: openRequestsCount,
          activeShipments,
          deliveredShipments: statusCounts.delivered,
          totalShipments: shipments.length,
          totalDrivers: drivers.length,
          availableDrivers: drivers.filter((d) => d.availability === 'available').length,
          totalVehicles: vehicles.length,
          activeVehicles: vehicles.filter((v) => v.status === 'active').length,
          totalRoutes: routes.length,
          estimatedRevenue: Math.round(estimatedRevenue),
          deliverySuccessRate,
        },
        statusBreakdown: statusCounts,
        fleetSummary: {
          drivers: {
            available: drivers.filter((d) => d.availability === 'available').length,
            on_trip: drivers.filter((d) => d.availability === 'on_trip').length,
            off_duty: drivers.filter((d) => d.availability === 'off_duty').length,
          },
          vehicles: {
            active: vehicles.filter((v) => v.status === 'active').length,
            in_maintenance: vehicles.filter((v) => v.status === 'in_maintenance').length,
            retired: vehicles.filter((v) => v.status === 'retired').length,
          },
        },
        monthlyTrend: Object.values(monthBuckets),
        recentShipments: shipments.slice(0, 6),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getIncomingRequests = async (req, res, next) => {
  try {
    const requests = await Shipment.find({
      status: 'pending',
      $or: [
        { provider: req.provider._id, providerStatus: 'pending_approval' },
        { provider: null, providerStatus: 'unassigned' },
      ],
    })
      .populate('customer', 'name email phone company')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: requests.length, data: requests });
  } catch (error) {
    next(error);
  }
};

const acceptShipmentRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });

    const shipment = await Shipment.findOne({
      _id: id,
      status: 'pending',
      $or: [{ provider: req.provider._id }, { provider: null }],
    });

    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Pending shipment request not found or already claimed' });
    }

    shipment.provider = req.provider._id;
    shipment.providerStatus = 'accepted';
    shipment.status = 'accepted';
    shipment.timeline.push({
      status: 'accepted',
      title: 'Accepted by Logistics Provider',
      note: `${req.provider.companyName} accepted the shipment request`,
      location: shipment.pickupAddress,
      actorRole: 'provider',
      timestamp: new Date(),
    });
    await shipment.save();

    const customerDoc = await Customer.findById(shipment.customer);
    const recipientUserId = shipment.bookedBy || customerDoc?.user;
    if (recipientUserId) {
      await createNotification({
        user: recipientUserId,
        title: 'Shipment Accepted',
        message: `${req.provider.companyName} accepted shipment ${shipment.trackingId}.`,
        type: 'success',
        link: `/customer/shipments/${shipment._id}`,
      });

      // Send email notification
      const User = require('../models/User');
      const user = await User.findById(recipientUserId);
      if (user) {
        await sendShipmentAcceptedEmail({
          customerEmail: user.email,
          customerName: user.name,
          providerName: req.provider.companyName,
          trackingId: shipment.trackingId,
        }).catch(() => {});
      }

      // Emit real-time socket event
      const io = req.app.get('io');
      if (io) {
        io.to(`user-${recipientUserId}`).emit('shipment-accepted', {
          shipmentId: shipment._id,
          trackingId: shipment.trackingId,
          providerName: req.provider.companyName,
          message: `${req.provider.companyName} accepted your shipment`,
        });
        io.to(`shipment-${shipment._id}`).emit('shipment-status-changed', {
          shipmentId: shipment._id,
          status: 'accepted',
          message: 'Shipment accepted by provider',
        });
      }
    }

    await logActivity({
      actor: req.user,
      action: 'shipment_accepted',
      entityType: 'Shipment',
      entityId: shipment._id,
      details: `${req.provider.companyName} accepted ${shipment.trackingId}`,
    });

    res.status(200).json({ success: true, message: 'Shipment request accepted', data: shipment });
  } catch (error) {
    next(error);
  }
};

const rejectShipmentRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reason = String(req.body?.reason || 'Capacity unavailable for requested slot').trim();
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });

    const shipment = await Shipment.findOne({
      _id: id,
      status: 'pending',
      provider: req.provider._id,
    });

    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Assigned pending shipment request not found' });
    }

    shipment.providerStatus = 'rejected';
    shipment.status = 'rejected';
    shipment.rejectionReason = reason;
    shipment.timeline.push({
      status: 'rejected',
      title: 'Request Declined by Provider',
      note: reason,
      location: shipment.pickupAddress,
      actorRole: 'provider',
      timestamp: new Date(),
    });
    await shipment.save();

    const customerDoc = await Customer.findById(shipment.customer);
    const recipientUserId = shipment.bookedBy || customerDoc?.user;
    if (recipientUserId) {
      await createNotification({
        user: recipientUserId,
        title: 'Shipment Request Declined',
        message: `${req.provider.companyName} declined ${shipment.trackingId}: ${reason}`,
        type: 'danger',
        link: `/customer/shipments/${shipment._id}`,
      });
    }

    await logActivity({
      actor: req.user,
      action: 'shipment_rejected',
      entityType: 'Shipment',
      entityId: shipment._id,
      details: `${req.provider.companyName} declined ${shipment.trackingId}: ${reason}`,
    });

    res.status(200).json({ success: true, message: 'Shipment request declined', data: shipment });
  } catch (error) {
    next(error);
  }
};

const getProviderShipments = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = { provider: req.provider._id };
    if (status) filter.status = status;
    if (search) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ trackingId: rx }, { pickupAddress: rx }, { deliveryAddress: rx }];
    }

    const shipments = await Shipment.find(filter)
      .populate('customer', 'name email phone company')
      .populate('driver', 'name phone availability')
      .populate('vehicle', 'registrationNumber type brand model')
      .populate('route', 'name source destination distanceKm')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: shipments.length, data: shipments });
  } catch (error) {
    next(error);
  }
};

const updateProviderShipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });

    const shipment = await Shipment.findOne({ _id: id, provider: req.provider._id });
    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found in your organization' });

    const { status, driver, vehicle, route, currentLocation, note, estimatedDeliveryDate } = req.body;

    if (driver !== undefined) {
      if (driver) {
        if (!isValidId(driver)) return res.status(400).json({ success: false, message: 'Invalid driver ID' });
        const ownedDriver = await Driver.findOne({ _id: driver, provider: req.provider._id });
        if (!ownedDriver) return res.status(403).json({ success: false, message: 'Driver does not belong to your fleet' });
        shipment.driver = ownedDriver._id;
      } else {
        shipment.driver = null;
      }
    }

    if (vehicle !== undefined) {
      if (vehicle) {
        if (!isValidId(vehicle)) return res.status(400).json({ success: false, message: 'Invalid vehicle ID' });
        const ownedVehicle = await Vehicle.findOne({ _id: vehicle, provider: req.provider._id });
        if (!ownedVehicle) return res.status(403).json({ success: false, message: 'Vehicle does not belong to your fleet' });
        shipment.vehicle = ownedVehicle._id;
      } else {
        shipment.vehicle = null;
      }
    }

    if (route !== undefined) {
      if (route) {
        if (!isValidId(route)) return res.status(400).json({ success: false, message: 'Invalid route ID' });
        const ownedRoute = await Route.findOne({ _id: route, provider: req.provider._id });
        if (!ownedRoute) return res.status(403).json({ success: false, message: 'Route does not belong to your organization' });
        shipment.route = ownedRoute._id;
      } else {
        shipment.route = null;
      }
    }

    if (currentLocation !== undefined) shipment.currentLocation = String(currentLocation).trim();
    if (estimatedDeliveryDate !== undefined) {
      shipment.estimatedDeliveryDate = estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null;
    }

    const statusLabels = {
      accepted: 'Dispatch Scheduled',
      picked_up: 'Picked Up from Origin',
      in_transit: 'In Transit',
      out_for_delivery: 'Out for Delivery',
      delivered: 'Delivered Successfully',
      cancelled: 'Cancelled by Provider',
    };

    const statusChanged = status && status !== shipment.status;
    if (status) {
      if (!Object.keys(statusLabels).includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid operational status transition' });
      }
      shipment.status = status;
      if (status === 'delivered' && !shipment.deliveredDate) {
        shipment.deliveredDate = new Date();
      }
    }

    if (statusChanged || note || currentLocation !== undefined) {
      shipment.timeline.push({
        status: shipment.status,
        title: statusChanged ? statusLabels[shipment.status] : 'Shipment Assignment / Location Updated',
        note: note ? String(note).trim() : `Updated by ${req.provider.companyName}`,
        location: shipment.currentLocation || shipment.pickupAddress,
        actorRole: 'provider',
        timestamp: new Date(),
      });
    }

    await shipment.save();

    if (statusChanged) {
      const customerDoc = await Customer.findById(shipment.customer);
      const recipientUserId = shipment.bookedBy || customerDoc?.user;
      if (recipientUserId) {
        await createNotification({
          user: recipientUserId,
          title: `Shipment ${statusLabels[shipment.status]}`,
          message: `Shipment ${shipment.trackingId} is now "${shipment.status.replace(/_/g, ' ')}".`,
          type: shipment.status === 'delivered' ? 'success' : 'info',
          link: `/customer/shipments/${shipment._id}`,
        });

        // Send email when delivered
        if (shipment.status === 'delivered') {
          const User = require('../models/User');
          const user = await User.findById(recipientUserId);
          if (user) {
            await sendShipmentDeliveredEmail({
              customerEmail: user.email,
              customerName: user.name,
              trackingId: shipment.trackingId,
              deliveredDate: shipment.deliveredDate ? shipment.deliveredDate.toDateString() : 'today',
            }).catch(() => {});
          }
        }

        // Emit real-time socket event for status change
        const io = req.app.get('io');
        if (io) {
          io.to(`user-${recipientUserId}`).emit('shipment-status-changed', {
            shipmentId: shipment._id,
            trackingId: shipment.trackingId,
            status: shipment.status,
            message: `Shipment ${shipment.trackingId} is now "${shipment.status.replace(/_/g, ' ')}".`,
          });
          io.to(`shipment-${shipment._id}`).emit('shipment-status-changed', {
            shipmentId: shipment._id,
            status: shipment.status,
            message: `Shipment status updated to ${shipment.status}`,
          });
        }
      }
    }

    // Emit real-time location update if location changed
    if (currentLocation !== undefined) {
      const io = req.app.get('io');
      if (io) {
        io.to(`shipment-${shipment._id}`).emit('location-updated', {
          shipmentId: shipment._id,
          currentLocation: shipment.currentLocation,
          timestamp: new Date(),
        });
      }
    }

    const updated = await Shipment.findById(shipment._id)
      .populate('customer', 'name email phone company')
      .populate('driver', 'name phone')
      .populate('vehicle', 'registrationNumber type brand model')
      .populate('route', 'name source destination');

    res.status(200).json({ success: true, message: 'Shipment updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
};

const getProviderAnalytics = async (req, res, next) => {
  try {
    const providerId = req.provider._id;
    const [shipments, drivers, vehicles, routes] = await Promise.all([
      Shipment.find({ provider: providerId }).sort({ createdAt: 1 }),
      Driver.find({ provider: providerId }),
      Vehicle.find({ provider: providerId }),
      Route.find({ provider: providerId }),
    ]);

    const serviceBreakdown = { standard: 0, express: 0, freight: 0, cold_chain: 0 };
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
    const monthly = {};
    let totalWeightKg = 0;
    let totalRevenue = 0;

    shipments.forEach((s) => {
      if (serviceBreakdown[s.serviceType] !== undefined) serviceBreakdown[s.serviceType] += 1;
      if (statusCounts[s.status] !== undefined) statusCounts[s.status] += 1;
      totalWeightKg += Number(s.weightKg || 0);
      if (s.status !== 'cancelled' && s.status !== 'rejected') {
        totalRevenue += Number(s.estimatedCost || 0);
      }
      const d = new Date(s.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthly[key]) {
        monthly[key] = {
          month: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
          shipments: 0,
          delivered: 0,
          revenue: 0,
        };
      }
      monthly[key].shipments += 1;
      if (s.status === 'delivered') monthly[key].delivered += 1;
      if (s.status !== 'cancelled' && s.status !== 'rejected') monthly[key].revenue += Number(s.estimatedCost || 0);
    });

    const deliveredList = shipments.filter((s) => s.status === 'delivered' && s.deliveredDate && s.createdAt);
    const avgTransitHours =
      deliveredList.length > 0
        ? Math.round(
            deliveredList.reduce(
              (sum, s) => sum + Math.max((new Date(s.deliveredDate) - new Date(s.createdAt)) / 3600000, 1),
              0
            ) / deliveredList.length
          )
        : 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalShipments: shipments.length,
          delivered: statusCounts.delivered,
          active:
            statusCounts.accepted + statusCounts.picked_up + statusCounts.in_transit + statusCounts.out_for_delivery,
          totalWeightKg: Math.round(totalWeightKg),
          totalRevenue: Math.round(totalRevenue),
          avgTransitHours,
          activeDrivers: drivers.filter((d) => d.availability !== 'off_duty').length,
          activeVehicles: vehicles.filter((v) => v.status === 'active').length,
          activeRoutes: routes.filter((r) => r.status === 'active').length,
        },
        serviceBreakdown,
        statusBreakdown: statusCounts,
        monthlySeries: Object.values(monthly).slice(-6),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Provider Profile Image Upload ──────────────────────────────
const uploadProviderProfileImage = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) {
      return res.status(404).json({ success: false, message: 'Provider profile not found' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    provider.profileImage = dataUrl;
    await provider.save();

    res.status(200).json({
      success: true,
      message: 'Profile image uploaded successfully',
      data: { profileImage: provider.profileImage },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProviderProfile,
  updateProviderProfile,
  uploadProviderProfileImage,
  getProviderDashboard,
  getIncomingRequests,
  acceptShipmentRequest,
  rejectShipmentRequest,
  getProviderShipments,
  updateProviderShipment,
  getProviderAnalytics,
};
