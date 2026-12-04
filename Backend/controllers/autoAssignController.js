const Shipment = require('../models/Shipment');
const Provider = require('../models/Provider');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const Route = require('../models/Route');
const { createNotification, logActivity } = require('../utils/platformHelpers');

const getAutoAssignOptions = async (req, res, next) => {
  try {
    const { shipmentId } = req.params;
    const shipment = await Shipment.findById(shipmentId);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    const [providers, drivers, vehicles, routes] = await Promise.all([
      Provider.find({ status: 'approved', acceptingShipments: true })
        .select('companyName city state serviceTypes baseRatePerKg fleetCapacity')
        .limit(10),
      Driver.find({ availability: 'available' }).limit(20),
      Vehicle.find({ status: 'active' }).limit(20),
      Route.find({ status: 'active' }).limit(20),
    ]);

    res.status(200).json({
      success: true,
      data: {
        shipment: await shipment.populate('customer', 'name phone'),
        shipmentId: shipment._id,
        trackingId: shipment.trackingId,
        suggestedProviders: providers,
        availableDrivers: drivers,
        availableVehicles: vehicles,
        availableRoutes: routes,
      },
    });
  } catch (error) {
    next(error);
  }
};

const autoAssignShipment = async (req, res, next) => {
  try {
    const { shipmentId } = req.params;
    const { providerId, driverId, vehicleId, routeId } = req.body;

    const shipment = await Shipment.findById(shipmentId);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    if (providerId) {
      const provider = await Provider.findById(providerId);
      if (!provider || provider.status !== 'approved') {
        return res.status(400).json({ success: false, message: 'Invalid or unapproved provider' });
      }
      shipment.provider = providerId;
      shipment.providerStatus = 'accepted';
      shipment.status = 'accepted';
    }

    if (driverId) {
      const driver = await Driver.findById(driverId);
      if (!driver || driver.availability !== 'available') {
        return res.status(400).json({ success: false, message: 'Driver not available' });
      }
      shipment.driver = driverId;
      driver.availability = 'on_trip';
      await driver.save();
    }

    if (vehicleId) {
      const vehicle = await Vehicle.findById(vehicleId);
      if (!vehicle || vehicle.status !== 'active') {
        return res.status(400).json({ success: false, message: 'Vehicle not active' });
      }
      shipment.vehicle = vehicleId;
    }

    if (routeId) {
      const route = await Route.findById(routeId);
      if (!route) {
        return res.status(400).json({ success: false, message: 'Route not found' });
      }
      shipment.route = routeId;
    }

    shipment.timeline.push({
      status: shipment.status,
      title: 'Auto-Assigned',
      note: 'Shipment auto-assigned with provider, driver, vehicle, and route',
      location: shipment.currentLocation || shipment.pickupAddress,
      actorRole: 'system',
      timestamp: new Date(),
    });

    await shipment.save();

    await logActivity({
      actor: req.user,
      action: 'shipment_auto_assigned',
      entityType: 'Shipment',
      entityId: shipment._id,
      details: `Auto-assigned ${shipment.trackingId}`,
    });

    res.status(200).json({
      success: true,
      message: 'Shipment auto-assigned successfully',
      data: shipment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAutoAssignOptions, autoAssignShipment };