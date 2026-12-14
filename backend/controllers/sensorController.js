const mongoose = require('mongoose');
const SensorData = require('../models/SensorData');
const EmergencyAlert = require('../models/EmergencyAlert');

/**
 * Build EmergencyAlert documents only when an emergency flag transitions from false -> true,
 * preventing repeated duplicate alerts while an active state remains continuously true.
 */
async function createTransitionAlerts(record, previousRecord) {
  const alertsToCreate = [];

  const wasSosActive = Boolean(previousRecord && previousRecord.sos);
  if (record.sos && !wasSosActive) {
    alertsToCreate.push({
      sensorRecordId: record._id,
      type: 'SOS',
      message: `SOS button activated on ${record.deviceId || 'BLIND-STICK-01'} at (${record.latitude.toFixed(4)}, ${record.longitude.toFixed(4)})`,
      latitude: record.latitude,
      longitude: record.longitude,
      spo2: record.spo2,
      pulseRate: record.pulseRate,
      temperature: record.temperature,
      deviceId: record.deviceId || 'BLIND-STICK-01',
    });
  }

  const wasFallActive = Boolean(previousRecord && previousRecord.fallDetected);
  if (record.fallDetected && !wasFallActive) {
    alertsToCreate.push({
      sensorRecordId: record._id,
      type: 'FALL',
      message: `Fall detected on ${record.deviceId || 'BLIND-STICK-01'} at (${record.latitude.toFixed(4)}, ${record.longitude.toFixed(4)})`,
      latitude: record.latitude,
      longitude: record.longitude,
      spo2: record.spo2,
      pulseRate: record.pulseRate,
      temperature: record.temperature,
      deviceId: record.deviceId || 'BLIND-STICK-01',
    });
  }

  if (alertsToCreate.length === 0) {
    return [];
  }

  return EmergencyAlert.insertMany(alertsToCreate);
}

/**
 * Build MongoDB filter query from GET /api/data query parameters.
 */
function buildSensorFilter(query) {
  const filter = {
    $nor: [{ latitude: 0, longitude: 0 }],
  };

  if (query.sos === 'true' || query.sos === 'false') {
    filter.sos = query.sos === 'true';
  }

  if (query.fallDetected === 'true' || query.fallDetected === 'false') {
    filter.fallDetected = query.fallDetected === 'true';
  }

  if (query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) {
    const start = new Date(`${query.date}T00:00:00.000Z`);
    const end = new Date(`${query.date}T23:59:59.999Z`);
    if (query.tzOffset !== undefined && Number.isFinite(Number(query.tzOffset))) {
      const offsetMs = Number(query.tzOffset) * 60 * 1000;
      start.setTime(start.getTime() + offsetMs);
      end.setTime(end.getTime() + offsetMs);
    }
    filter.createdAt = { $gte: start, $lte: end };
  }

  if (query.search && String(query.search).trim()) {
    const term = String(query.search).trim();
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const orClauses = [{ deviceId: regex }];

    if (mongoose.Types.ObjectId.isValid(term)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(term) });
    }

    const numericTerm = Number(term);
    if (Number.isFinite(numericTerm)) {
      orClauses.push(
        { spo2: numericTerm },
        { pulseRate: numericTerm },
        { temperature: numericTerm },
        { latitude: numericTerm },
        { longitude: numericTerm }
      );
    }

    if (term.toLowerCase() === 'sos') {
      orClauses.push({ sos: true });
    }
    if (term.toLowerCase() === 'fall') {
      orClauses.push({ fallDetected: true });
    }

    filter.$or = orClauses;
  }

  return filter;
}

/**
 * POST /api/data
 */
async function createSensorData(req, res, next) {
  try {
    const previousRecord = await SensorData.findOne().sort({ createdAt: -1 }).lean();
    const record = await SensorData.create(req.validatedSensor);
    const alertsTriggered = await createTransitionAlerts(record, previousRecord);

    const io = req.app.get('io');
    if (io) {
      io.emit('sensor:new', record);
      if (alertsTriggered.length > 0) {
        io.emit('emergency:alert', alertsTriggered);
      }
    }

    res.status(201).json({
      success: true,
      data: record,
      alertsTriggered,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/data
 */
async function getSensorData(req, res, next) {
  try {
    const filter = buildSensorFilter(req.query);
    const sortOrder = req.query.sort === 'oldest' ? 1 : -1;
    const fetchAll = req.query.all === 'true';

    if (fetchAll) {
      const records = await SensorData.find(filter)
        .sort({ createdAt: sortOrder })
        .lean();

      return res.json({
        success: true,
        data: records,
        pagination: {
          total: records.length,
          page: 1,
          limit: records.length,
          totalPages: 1,
        },
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      SensorData.find(filter).sort({ createdAt: sortOrder }).skip(skip).limit(limit).lean(),
      SensorData.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: records,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/data/latest
 */
async function getLatestSensorData(req, res, next) {
  try {
    const latest = await SensorData.findOne({
      $nor: [{ latitude: 0, longitude: 0 }],
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json({
      success: true,
      data: latest || null,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/data/:id
 */
async function getSensorDataById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sensor record ID',
      });
    }

    const record = await SensorData.findById(id).lean();
    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Sensor record not found',
      });
    }

    res.json({
      success: true,
      data: record,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/data/:id
 */
async function updateSensorData(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sensor record ID',
      });
    }

    const existing = await SensorData.findById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Sensor record not found',
      });
    }

    const previousSnapshot = existing.toObject();
    Object.assign(existing, req.validatedSensor);
    const updated = await existing.save();

    const alertsTriggered = await createTransitionAlerts(updated, previousSnapshot);

    const io = req.app.get('io');
    if (io) {
      io.emit('sensor:updated', updated);
      if (alertsTriggered.length > 0) {
        io.emit('emergency:alert', alertsTriggered);
      }
    }

    res.json({
      success: true,
      data: updated,
      alertsTriggered,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/data/:id
 */
async function deleteSensorData(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sensor record ID',
      });
    }

    const deleted = await SensorData.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Sensor record not found',
      });
    }

    const alertResult = await EmergencyAlert.deleteMany({ sensorRecordId: id });

    const io = req.app.get('io');
    if (io) {
      io.emit('sensor:deleted', { id });
      if (alertResult.deletedCount > 0) {
        io.emit('alert:deleted', { sensorRecordId: id });
      }
    }

    res.json({
      success: true,
      message: 'Sensor record deleted successfully',
      id,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createSensorData,
  getSensorData,
  getLatestSensorData,
  getSensorDataById,
  updateSensorData,
  deleteSensorData,
};
