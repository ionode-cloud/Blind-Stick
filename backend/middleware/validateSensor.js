const SENSOR_BOUNDS = {
  spo2: { min: 0, max: 100, label: 'SpO2 (%)' },
  pulseRate: { min: 0, max: 250, label: 'Pulse Rate (BPM)' },
  temperature: { min: -20, max: 60, label: 'Temperature (°C)' },
  latitude: { min: -90, max: 90, label: 'Latitude' },
  longitude: { min: -180, max: 180, label: 'Longitude' },
};

function parseFiniteNumber(value) {
  if (typeof value === 'boolean' || value === null || value === undefined) {
    return NaN;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return NaN;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
}

function parseBooleanStrict(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}

/**
 * Validate incoming sensor payloads for POST (full) and PUT (full or partial).
 */
function validateSensorPayload({ requireAll = true } = {}) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];
    const sanitized = {};

    for (const [field, rules] of Object.entries(SENSOR_BOUNDS)) {
      if (body[field] === undefined) {
        if (requireAll) {
          errors.push(`${rules.label} (${field}) is required`);
        }
        continue;
      }

      const num = parseFiniteNumber(body[field]);
      if (Number.isNaN(num)) {
        errors.push(`${rules.label} (${field}) must be a valid number`);
        continue;
      }

      if (num < rules.min || num > rules.max) {
        errors.push(`${rules.label} (${field}) must be between ${rules.min} and ${rules.max}`);
        continue;
      }

      sanitized[field] = num;
    }

    for (const boolField of ['sos', 'fallDetected']) {
      if (body[boolField] === undefined) {
        if (requireAll) {
          sanitized[boolField] = false;
        }
        continue;
      }

      const parsed = parseBooleanStrict(body[boolField]);
      if (parsed === null) {
        errors.push(`${boolField} must be a boolean (true or false)`);
      } else {
        sanitized[boolField] = parsed;
      }
    }

    if (body.deviceId !== undefined) {
      if (typeof body.deviceId !== 'string' || !body.deviceId.trim()) {
        errors.push('deviceId must be a non-empty string');
      } else if (body.deviceId.trim().length > 64) {
        errors.push('deviceId cannot exceed 64 characters');
      } else {
        sanitized.deviceId = body.deviceId.trim();
      }
    }

    if (
      sanitized.latitude !== undefined &&
      sanitized.longitude !== undefined &&
      sanitized.latitude === 0 &&
      sanitized.longitude === 0
    ) {
      errors.push('Invalid GPS coordinates: latitude 0 and longitude 0 indicates no GPS fix');
    }

    if (!requireAll && Object.keys(sanitized).length === 0 && errors.length === 0) {
      errors.push('At least one valid sensor field must be provided for update');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    req.validatedSensor = sanitized;
    next();
  };
}

module.exports = {
  validateSensorPayload,
  SENSOR_BOUNDS,
};
