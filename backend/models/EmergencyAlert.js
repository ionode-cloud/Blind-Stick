const mongoose = require('mongoose');

const emergencyAlertSchema = new mongoose.Schema(
  {
    sensorRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SensorData',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['SOS', 'FALL'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
    spo2: {
      type: Number,
      required: true,
    },
    pulseRate: {
      type: Number,
      required: true,
    },
    temperature: {
      type: Number,
      required: true,
    },
    deviceId: {
      type: String,
      default: 'BLIND-STICK-01',
    },
    acknowledged: {
      type: Boolean,
      default: false,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    acknowledgedBy: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

emergencyAlertSchema.index({ createdAt: -1 });
emergencyAlertSchema.index({ type: 1, acknowledged: 1 });

module.exports = mongoose.model('EmergencyAlert', emergencyAlertSchema);
