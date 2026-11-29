const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      default: null,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      required: [true, 'Vehicle type is required'],
      enum: ['truck', 'van', 'bike', 'car', 'trailer'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1990, 'Year must be 1990 or later'],
      max: [new Date().getFullYear() + 1, 'Year cannot be in the future'],
    },
    capacityKg: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1 kg'],
    },
    status: {
      type: String,
      enum: ['active', 'in_maintenance', 'retired'],
      default: 'active',
    },
    lastMaintenanceDate: {
      type: Date,
      default: null,
    },
    fuelType: {
      type: String,
      enum: ['diesel', 'petrol', 'electric', 'cng'],
      default: 'diesel',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
