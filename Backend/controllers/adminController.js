const mongoose = require('mongoose');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Provider = require('../models/Provider');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const Route = require('../models/Route');
const Shipment = require('../models/Shipment');
const ActivityLog = require('../models/ActivityLog');
const SupportTicket = require('../models/SupportTicket');
const ContactInquiry = require('../models/ContactInquiry');
const PlatformSettings = require('../models/PlatformSettings');
const { createNotification, logActivity } = require('../utils/platformHelpers');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getAdminDashboard = async (req, res, next) => {
  try {
    const [
      totalCustomers,
      totalProviders,
      pendingProvidersCount,
      approvedProvidersCount,
      totalDrivers,
      totalVehicles,
      totalRoutes,
      shipments,
      pendingProviders,
      recentActivity,
      openTicketsCount,
      newInquiriesCount,
    ] = await Promise.all([
      Customer.countDocuments(),
      Provider.countDocuments(),
      Provider.countDocuments({ status: 'pending' }),
      Provider.countDocuments({ status: 'approved' }),
      Driver.countDocuments(),
      Vehicle.countDocuments(),
      Route.countDocuments(),
      Shipment.find().sort({ createdAt: -1 }),
      Provider.find({ status: 'pending' }).sort({ createdAt: -1 }).limit(5),
      ActivityLog.find().sort({ createdAt: -1 }).limit(12),
      SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      ContactInquiry.countDocuments({ status: 'new' }),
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

    let platformRevenue = 0;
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
        platformRevenue += Number(s.estimatedCost || 0);
      }
      const d = new Date(s.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthBuckets[key]) {
        monthBuckets[key].total += 1;
        if (s.status === 'delivered') monthBuckets[key].delivered += 1;
      }
    });

    res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalCustomers,
          totalProviders,
          pendingProviders: pendingProvidersCount,
          approvedProviders: approvedProvidersCount,
          totalShipments: shipments.length,
          activeShipments:
            statusCounts.pending +
            statusCounts.accepted +
            statusCounts.picked_up +
            statusCounts.in_transit +
            statusCounts.out_for_delivery,
          deliveredShipments: statusCounts.delivered,
          totalDrivers,
          totalVehicles,
          totalRoutes,
          platformRevenue: Math.round(platformRevenue),
          openTicketsCount,
          newInquiriesCount,
        },
        statusBreakdown: statusCounts,
        monthlyTrend: Object.values(monthBuckets),
        pendingProviders,
        recentActivity,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Providers Management & Approval Workflow ─────────────────
const getProviders = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ companyName: rx }, { contactName: rx }, { email: rx }, { city: rx }];
    }

    const providers = await Provider.find(filter)
      .populate('user', 'name email isActive lastLogin')
      .sort({ createdAt: -1 });

    // Attach real fleet & shipment counts per provider
    const enriched = await Promise.all(
      providers.map(async (p) => {
        const [driversCount, vehiclesCount, shipmentsCount] = await Promise.all([
          Driver.countDocuments({ provider: p._id }),
          Vehicle.countDocuments({ provider: p._id }),
          Shipment.countDocuments({ provider: p._id }),
        ]);
        return {
          ...p.toObject(),
          driversCount,
          vehiclesCount,
          shipmentsCount,
        };
      })
    );

    res.status(200).json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    next(error);
  }
};

const approveProvider = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid provider ID' });

    const provider = await Provider.findById(id);
    if (!provider) return res.status(404).json({ success: false, message: 'Provider not found' });

    provider.status = 'approved';
    provider.rejectionReason = '';
    provider.approvedAt = new Date();
    provider.approvedBy = req.user._id;
    await provider.save();

    await createNotification({
      user: provider.user,
      title: 'Provider Account Approved',
      message: `${provider.companyName} is now approved! Full operational access is unlocked.`,
      type: 'success',
      link: '/provider/dashboard',
    });

    await logActivity({
      actor: req.user,
      action: 'provider_approved',
      entityType: 'Provider',
      entityId: provider._id,
      details: `Approved logistics provider ${provider.companyName}`,
    });

    res.status(200).json({ success: true, message: 'Provider approved successfully', data: provider });
  } catch (error) {
    next(error);
  }
};

const rejectProvider = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reason = String(req.body?.reason || 'Application did not meet verification requirements').trim();
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid provider ID' });

    const provider = await Provider.findById(id);
    if (!provider) return res.status(404).json({ success: false, message: 'Provider not found' });

    provider.status = 'rejected';
    provider.rejectionReason = reason;
    await provider.save();

    await createNotification({
      user: provider.user,
      title: 'Provider Application Update',
      message: `Application for ${provider.companyName} was rejected: ${reason}`,
      type: 'danger',
      link: '/provider/profile',
    });

    await logActivity({
      actor: req.user,
      action: 'provider_rejected',
      entityType: 'Provider',
      entityId: provider._id,
      details: `Rejected ${provider.companyName}: ${reason}`,
    });

    res.status(200).json({ success: true, message: 'Provider rejected', data: provider });
  } catch (error) {
    next(error);
  }
};

const suspendProvider = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reason = String(req.body?.reason || 'Suspended by platform administrator').trim();
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid provider ID' });

    const provider = await Provider.findById(id);
    if (!provider) return res.status(404).json({ success: false, message: 'Provider not found' });

    provider.status = 'suspended';
    provider.rejectionReason = reason;
    await provider.save();

    await createNotification({
      user: provider.user,
      title: 'Provider Account Suspended',
      message: `${provider.companyName} was suspended: ${reason}`,
      type: 'warning',
      link: '/provider/profile',
    });

    await logActivity({
      actor: req.user,
      action: 'provider_suspended',
      entityType: 'Provider',
      entityId: provider._id,
      details: `Suspended ${provider.companyName}: ${reason}`,
    });

    res.status(200).json({ success: true, message: 'Provider suspended', data: provider });
  } catch (error) {
    next(error);
  }
};

// ── Admin Customer Management ────────────────────────────────
const getAdminCustomers = async (req, res, next) => {
  try {
    const customers = await Customer.find().populate('user', 'isActive lastLogin').sort({ createdAt: -1 });
    const enriched = await Promise.all(
      customers.map(async (c) => {
        const shipmentsCount = await Shipment.countDocuments({ customer: c._id });
        return { ...c.toObject(), shipmentsCount };
      })
    );
    res.status(200).json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    next(error);
  }
};

const toggleCustomerStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid customer ID' });

    const customer = await Customer.findById(id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    customer.status = customer.status === 'active' ? 'inactive' : 'active';
    await customer.save();

    if (customer.user) {
      await User.findByIdAndUpdate(customer.user, { isActive: customer.status === 'active' });
    }

    await logActivity({
      actor: req.user,
      action: 'customer_status_toggled',
      entityType: 'Customer',
      entityId: customer._id,
      details: `Set customer ${customer.name} to ${customer.status}`,
    });

    res.status(200).json({ success: true, message: `Customer ${customer.status}`, data: customer });
  } catch (error) {
    next(error);
  }
};

const deleteAdminCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid customer ID' });

    const customer = await Customer.findById(id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    // Prevent deletion when shipments are still linked to this customer
    const shipmentCount = await Shipment.countDocuments({ customer: customer._id });
    if (shipmentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete customer. ${shipmentCount} shipment(s) are linked to this customer. Reassign or remove the shipments first.`,
      });
    }

    const customerName = customer.name;
    const customerEmail = customer.email;
    const linkedUserId = customer.user;

    await Customer.findByIdAndDelete(id);

    // Remove the linked User account so the deleted customer can no longer sign in
    if (linkedUserId) {
      await User.findByIdAndDelete(linkedUserId);
    }

    await logActivity({
      actor: req.user,
      action: 'customer_deleted',
      entityType: 'Customer',
      entityId: customer._id,
      details: `Permanently deleted customer ${customerName} (${customerEmail})`,
    });

    res.status(200).json({ success: true, message: 'Customer deleted successfully', data: { id } });
  } catch (error) {
    next(error);
  }
};

// ── Admin Platform Shipments & Fleet ─────────────────────────
const getAdminShipments = async (req, res, next) => {
  try {
    const shipments = await Shipment.find()
      .populate('customer', 'name email phone company')
      .populate('provider', 'companyName city status')
      .populate('driver', 'name phone')
      .populate('vehicle', 'registrationNumber type brand')
      .populate('route', 'name source destination')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: shipments.length, data: shipments });
  } catch (error) {
    next(error);
  }
};

const adminUpdateShipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });

    const shipment = await Shipment.findById(id);
    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });

    const { provider, status, currentLocation, note, driver, vehicle, route } = req.body;

    if (provider !== undefined) {
      if (provider) {
        const provDoc = await Provider.findById(provider);
        if (!provDoc) return res.status(404).json({ success: false, message: 'Provider not found' });
        shipment.provider = provDoc._id;
        if (shipment.providerStatus === 'unassigned') shipment.providerStatus = 'pending_approval';
        await createNotification({
          user: provDoc.user,
          title: 'Shipment Assigned by Admin',
          message: `Shipment ${shipment.trackingId} has been assigned to ${provDoc.companyName}.`,
          type: 'info',
          link: '/provider/requests',
        });
      } else {
        shipment.provider = null;
        shipment.providerStatus = 'unassigned';
      }
    }

    if (driver !== undefined) shipment.driver = driver || null;
    if (vehicle !== undefined) shipment.vehicle = vehicle || null;
    if (route !== undefined) shipment.route = route || null;
    if (currentLocation !== undefined) shipment.currentLocation = String(currentLocation).trim();

    if (status && status !== shipment.status) {
      shipment.status = status;
      if (status === 'delivered' && !shipment.deliveredDate) shipment.deliveredDate = new Date();
      shipment.timeline.push({
        status,
        title: `Status Updated to ${status.replace(/_/g, ' ')}`,
        note: note ? String(note).trim() : 'Updated by Platform Admin',
        location: shipment.currentLocation || shipment.pickupAddress,
        actorRole: 'admin',
        timestamp: new Date(),
      });
    }

    await shipment.save();

    const populated = await Shipment.findById(shipment._id)
      .populate('customer', 'name email phone')
      .populate('provider', 'companyName city')
      .populate('driver', 'name phone')
      .populate('vehicle', 'registrationNumber type');

    await logActivity({
      actor: req.user,
      action: 'admin_updated_shipment',
      entityType: 'Shipment',
      entityId: shipment._id,
      details: `Updated ${shipment.trackingId} (${shipment.status})`,
    });

    res.status(200).json({ success: true, message: 'Shipment updated', data: populated });
  } catch (error) {
    next(error);
  }
};

const deleteAdminShipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid shipment ID' });

    const shipment = await Shipment.findById(id)
      .populate('provider', 'user companyName')
      .populate('customer', 'name email');
    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });

    // Prevent deletion of shipments that are already in transit or delivered
    const nonDeletableStatuses = ['picked_up', 'in_transit', 'out_for_delivery', 'delivered'];
    if (nonDeletableStatuses.includes(shipment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete shipment ${shipment.trackingId} with status "${shipment.status}". Only pending, accepted, cancelled, or rejected shipments can be deleted.`,
      });
    }

    const trackingId = shipment.trackingId;
    const providerUser = shipment.provider?.user;

    await Shipment.findByIdAndDelete(id);

    // Notify the provider if the shipment was assigned to them
    if (providerUser) {
      await createNotification({
        user: providerUser,
        title: 'Shipment Deleted by Admin',
        message: `Shipment ${trackingId} has been deleted by the platform administrator.`,
        type: 'warning',
        link: '/provider/shipments',
      });
    }

    await logActivity({
      actor: req.user,
      action: 'admin_deleted_shipment',
      entityType: 'Shipment',
      entityId: id,
      details: `Deleted shipment ${trackingId} (${shipment.status})`,
    });

    res.status(200).json({ success: true, message: 'Shipment deleted successfully', data: { id } });
  } catch (error) {
    next(error);
  }
};

// ── Admin Analytics & Reports ────────────────────────────────
const getAdminAnalytics = async (req, res, next) => {
  try {
    const [shipments, providers, drivers, vehicles] = await Promise.all([
      Shipment.find().populate('provider', 'companyName').sort({ createdAt: 1 }),
      Provider.find(),
      Driver.find(),
      Vehicle.find(),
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
    const serviceCounts = { standard: 0, express: 0, freight: 0, cold_chain: 0 };
    const monthly = {};
    const providerStatsMap = {};

    shipments.forEach((s) => {
      if (statusCounts[s.status] !== undefined) statusCounts[s.status] += 1;
      if (serviceCounts[s.serviceType] !== undefined) serviceCounts[s.serviceType] += 1;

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
      if (s.status !== 'cancelled' && s.status !== 'rejected') {
        monthly[key].revenue += Number(s.estimatedCost || 0);
      }

      if (s.provider) {
        const pid = String(s.provider._id);
        if (!providerStatsMap[pid]) {
          providerStatsMap[pid] = {
            companyName: s.provider.companyName,
            total: 0,
            delivered: 0,
            revenue: 0,
          };
        }
        providerStatsMap[pid].total += 1;
        if (s.status === 'delivered') providerStatsMap[pid].delivered += 1;
        if (s.status !== 'cancelled' && s.status !== 'rejected') {
          providerStatsMap[pid].revenue += Number(s.estimatedCost || 0);
        }
      }
    });

    const providerLeaderboard = Object.values(providerStatsMap).sort((a, b) => b.total - a.total);

    res.status(200).json({
      success: true,
      data: {
        totals: {
          shipments: shipments.length,
          delivered: statusCounts.delivered,
          providers: providers.length,
          approvedProviders: providers.filter((p) => p.status === 'approved').length,
          drivers: drivers.length,
          vehicles: vehicles.length,
        },
        statusBreakdown: statusCounts,
        serviceBreakdown: serviceCounts,
        monthlySeries: Object.values(monthly).slice(-6),
        providerLeaderboard,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAdminActivity = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

const getAdminReportsData = async (req, res, next) => {
  try {
    const [tickets, inquiries, providers, shipments] = await Promise.all([
      SupportTicket.find()
        .populate('user', 'name email')
        .populate('shipment', 'trackingId status')
        .sort({ updatedAt: -1 }),
      ContactInquiry.find().sort({ createdAt: -1 }),
      Provider.find().sort({ createdAt: -1 }),
      Shipment.find()
        .populate('customer', 'name email')
        .populate('provider', 'companyName')
        .sort({ createdAt: -1 })
        .limit(100),
    ]);

    res.status(200).json({
      success: true,
      data: { tickets, inquiries, providers, shipments },
    });
  } catch (error) {
    next(error);
  }
};

const updateTicketAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reply } = req.body;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid ticket ID' });

    const ticket = await SupportTicket.findById(id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

    if (status) ticket.status = status;
    if (reply && String(reply).trim()) {
      ticket.messages.push({
        sender: req.user._id,
        senderName: req.user.name,
        senderRole: 'admin',
        text: String(reply).trim(),
      });
    }
    await ticket.save();

    await createNotification({
      user: ticket.user,
      title: `Support Ticket ${ticket.ticketNumber} Updated`,
      message: reply ? `Admin replied to "${ticket.subject}".` : `Ticket status changed to ${ticket.status}.`,
      type: 'info',
      link: '/customer/support',
    });

    res.status(200).json({ success: true, message: 'Ticket updated', data: ticket });
  } catch (error) {
    next(error);
  }
};

const updateInquiryAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid inquiry ID' });

    const inquiry = await ContactInquiry.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });

    res.status(200).json({ success: true, message: 'Inquiry updated', data: inquiry });
  } catch (error) {
    next(error);
  }
};

const getPlatformSettings = async (req, res, next) => {
  try {
    let settings = await PlatformSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = await PlatformSettings.create({ key: 'global' });
    }
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

const updatePlatformSettings = async (req, res, next) => {
  try {
    let settings = await PlatformSettings.findOne({ key: 'global' });
    if (!settings) settings = new PlatformSettings({ key: 'global' });

    const allowed = [
      'platformName',
      'supportEmail',
      'supportPhone',
      'currency',
      'standardRatePerKg',
      'expressMultiplier',
      'freightMultiplier',
      'coldChainMultiplier',
      'requireProviderApproval',
      'maintenanceMode',
      'announcementBanner',
    ];
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) settings[f] = req.body[f];
    });
    settings.updatedBy = req.user._id;
    await settings.save();

    await logActivity({
      actor: req.user,
      action: 'platform_settings_updated',
      entityType: 'PlatformSettings',
      entityId: settings._id,
      details: 'Updated global platform configuration',
    });

    res.status(200).json({ success: true, message: 'Platform settings saved', data: settings });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getProviders,
  approveProvider,
  rejectProvider,
  suspendProvider,
  getAdminCustomers,
  toggleCustomerStatus,
  deleteAdminCustomer,
  getAdminShipments,
  adminUpdateShipment,
  deleteAdminShipment,
  getAdminAnalytics,
  getAdminActivity,
  getAdminReportsData,
  updateTicketAdmin,
  updateInquiryAdmin,
  getPlatformSettings,
  updatePlatformSettings,
};
