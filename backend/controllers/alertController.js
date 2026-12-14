const mongoose = require('mongoose');
const EmergencyAlert = require('../models/EmergencyAlert');

/**
 * GET /api/alerts
 */
async function getAlerts(req, res, next) {
  try {
    const filter = {};
    if (req.query.type === 'SOS' || req.query.type === 'FALL') {
      filter.type = req.query.type;
    }
    if (req.query.acknowledged === 'true' || req.query.acknowledged === 'false') {
      filter.acknowledged = req.query.acknowledged === 'true';
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const [alerts, total, unacknowledgedCount] = await Promise.all([
      EmergencyAlert.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      EmergencyAlert.countDocuments(filter),
      EmergencyAlert.countDocuments({ acknowledged: false }),
    ]);

    res.json({
      success: true,
      data: alerts,
      unacknowledgedCount,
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
 * PATCH /api/alerts/:id/acknowledge
 */
async function acknowledgeAlert(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid alert ID',
      });
    }

    const alert = await EmergencyAlert.findByIdAndUpdate(
      id,
      {
        acknowledged: true,
        acknowledgedAt: new Date(),
        acknowledgedBy: req.user ? req.user.email : 'operator',
      },
      { new: true }
    ).lean();

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Emergency alert not found',
      });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('alert:acknowledged', alert);
    }

    res.json({
      success: true,
      data: alert,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAlerts,
  acknowledgeAlert,
};
