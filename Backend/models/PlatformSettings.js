const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'global',
    },
    platformName: {
      type: String,
      default: 'RouteFlow Logistics',
      trim: true,
    },
    supportEmail: {
      type: String,
      default: 'support@routeflow.io',
      trim: true,
    },
    supportPhone: {
      type: String,
      default: '+91 800-555-0199',
      trim: true,
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    standardRatePerKg: {
      type: Number,
      default: 45,
      min: 1,
    },
    expressMultiplier: {
      type: Number,
      default: 1.5,
      min: 1,
    },
    freightMultiplier: {
      type: Number,
      default: 1.25,
      min: 1,
    },
    coldChainMultiplier: {
      type: Number,
      default: 1.8,
      min: 1,
    },
    requireProviderApproval: {
      type: Boolean,
      default: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    announcementBanner: {
      type: String,
      default: '',
      trim: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
