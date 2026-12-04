const mongoose = require('mongoose');

const timelineEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    note: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    actorRole: { type: String, default: 'system' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      unique: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      default: null,
    },
    providerStatus: {
      type: String,
      enum: ['unassigned', 'pending_approval', 'accepted', 'rejected'],
      default: 'unassigned',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    pickupAddress: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
    },
    deliveryAddress: {
      type: String,
      required: [true, 'Delivery address is required'],
      trim: true,
    },
    pickupContactName: {
      type: String,
      trim: true,
      default: '',
    },
    pickupContactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    deliveryContactName: {
      type: String,
      trim: true,
      default: '',
    },
    deliveryContactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'picked_up',
        'in_transit',
        'out_for_delivery',
        'delivered',
        'cancelled',
        'rejected',
      ],
      default: 'pending',
    },
    serviceType: {
      type: String,
      enum: ['standard', 'express', 'freight', 'cold_chain'],
      default: 'standard',
    },
    packageType: {
      type: String,
      trim: true,
      default: 'parcel',
    },
    dimensions: {
      type: String,
      trim: true,
      default: '',
    },
    weightKg: {
      type: Number,
      default: 0,
      min: [0, 'Weight cannot be negative'],
    },
    estimatedCost: {
      type: Number,
      default: 0,
      min: [0, 'Estimated cost cannot be negative'],
    },
    currentLocation: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    scheduledDate: {
      type: Date,
      default: null,
    },
    estimatedDeliveryDate: {
      type: Date,
      default: null,
    },
    deliveredDate: {
      type: Date,
      default: null,
    },
    deliveryProof: {
      fileName: { type: String, default: '' },
      originalName: { type: String, default: '' },
      filePath: { type: String, default: '' },
      fileSize: { type: Number, default: 0 },
      uploadedAt: { type: Date, default: null },
      mimetype: { type: String, default: '' },
      data: { type: String, default: '' }, // base64 encoded file data (Vercel compatible)
    },
    timeline: {
      type: [timelineEventSchema],
      default: [],
    },
  },
  { timestamps: true }
);

shipmentSchema.pre('save', function () {
  if (!this.trackingId) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.trackingId = `RF-${timestamp}-${random}`;
  }
  if (!this.timeline || this.timeline.length === 0) {
    this.timeline = [
      {
        status: this.status || 'pending',
        title: 'Shipment Created',
        note: 'Booking registered in RouteFlow platform',
        location: this.pickupAddress,
        actorRole: 'customer',
        timestamp: new Date(),
      },
    ];
  }
});

module.exports = mongoose.model('Shipment', shipmentSchema);
