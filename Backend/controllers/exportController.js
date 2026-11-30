const { createObjectCsvStringifier } = require('csv-writer');
const Shipment = require('../models/Shipment');

const exportShipmentsCSV = async (req, res, next) => {
  try {
    const { status, providerId, startDate, endDate } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (providerId) filter.provider = providerId;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const shipments = await Shipment.find(filter)
      .populate('customer', 'name email company')
      .populate('provider', 'companyName')
      .populate('driver', 'name')
      .populate('vehicle', 'registrationNumber')
      .sort({ createdAt: -1 });

    const csvStringifier = createObjectCsvStringifier({
      header: [
        { id: 'trackingId', title: 'Tracking ID' },
        { id: 'customer.name', title: 'Customer' },
        { id: 'provider.companyName', title: 'Provider' },
        { id: 'status', title: 'Status' },
        { id: 'serviceType', title: 'Service Type' },
        { id: 'weightKg', title: 'Weight (kg)' },
        { id: 'estimatedCost', title: 'Estimated Cost' },
        { id: 'pickupAddress', title: 'Pickup Address' },
        { id: 'deliveryAddress', title: 'Delivery Address' },
        { id: 'createdAt', title: 'Created At' },
      ],
    });

    const csv = csvStringifier.getHeaderString() + csvStringifier.stringifyRecords(shipments);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=routeflow-shipments-${new Date().toISOString().slice(0, 10)}.csv`);
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports = { exportShipmentsCSV };