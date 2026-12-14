const express = require('express');
const {
  createSensorData,
  getSensorData,
  getLatestSensorData,
  getSensorDataById,
  updateSensorData,
  deleteSensorData,
} = require('../controllers/sensorController');
const { validateSensorPayload } = require('../middleware/validateSensor');

const router = express.Router();

router.post('/', validateSensorPayload({ requireAll: true }), createSensorData);
router.get('/', getSensorData);
router.get('/latest', getLatestSensorData);
router.get('/:id', getSensorDataById);
router.put('/:id', validateSensorPayload({ requireAll: false }), updateSensorData);
router.delete('/:id', deleteSensorData);

module.exports = router;
