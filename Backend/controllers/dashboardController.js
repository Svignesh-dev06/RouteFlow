const Customer = require('../models/Customer');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const Shipment = require('../models/Shipment');

const getDashboardStats = async (req, res, next) => {
  try {
    const [totalCustomers, totalDrivers, totalVehicles, shipmentStats, driverStats, vehicleStats] = await Promise.all([
      Customer.countDocuments(),
      Driver.countDocuments(),
      Vehicle.countDocuments(),
      Shipment.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Driver.aggregate([{ $group: { _id: '$availability', count: { $sum: 1 } } }]),
      Vehicle.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    // Convert aggregation arrays into easy-to-use objects
    const shipmentCounts = shipmentStats.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const driverCounts = driverStats.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const vehicleCounts = vehicleStats.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    res.status(200).json({
      success: true,
      data: {
        totalCustomers,
        totalDrivers,
        totalVehicles,
        totalShipments: Object.values(shipmentCounts).reduce((a, b) => a + b, 0),
        shipments: {
          pending: shipmentCounts.pending || 0,
          picked_up: shipmentCounts.picked_up || 0,
          in_transit: shipmentCounts.in_transit || 0,
          delivered: shipmentCounts.delivered || 0,
          cancelled: shipmentCounts.cancelled || 0,
        },
        drivers: {
          available: driverCounts.available || 0,
          on_trip: driverCounts.on_trip || 0,
          off_duty: driverCounts.off_duty || 0,
        },
        vehicles: {
          active: vehicleCounts.active || 0,
          in_maintenance: vehicleCounts.in_maintenance || 0,
          retired: vehicleCounts.retired || 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
