const mongoose = require('mongoose');

const sensorDataSchema = new mongoose.Schema(
  {
    spo2: {
      type: Number,
      required: [true, 'SpO2 value is required'],
      min: [0, 'SpO2 cannot be below 0%'],
      max: [100, 'SpO2 cannot exceed 100%'],
    },
    pulseRate: {
      type: Number,
      required: [true, 'Pulse rate is required'],
      min: [0, 'Pulse rate cannot be negative'],
      max: [250, 'Pulse rate cannot exceed 250 BPM'],
    },
    temperature: {
      type: Number,
      required: [true, 'Temperature is required'],
      min: [-20, 'Temperature cannot be below -20 °C'],
      max: [60, 'Temperature cannot exceed 60 °C'],
    },
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90'],
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180'],
    },
    sos: {
      type: Boolean,
      default: false,
    },
    fallDetected: {
      type: Boolean,
      default: false,
    },
    deviceId: {
      type: String,
      trim: true,
      maxlength: [64, 'Device ID cannot exceed 64 characters'],
      default: 'BLIND-STICK-01',
    },
  },
  {
    timestamps: true,
  }
);

sensorDataSchema.index({ createdAt: -1 });
sensorDataSchema.index({ sos: 1, createdAt: -1 });
sensorDataSchema.index({ fallDetected: 1, createdAt: -1 });

module.exports = mongoose.model('SensorData', sensorDataSchema);
