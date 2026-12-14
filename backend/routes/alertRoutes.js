const express = require('express');
const { getAlerts, acknowledgeAlert } = require('../controllers/alertController');

const router = express.Router();

router.get('/', getAlerts);
router.patch('/:id/acknowledge', acknowledgeAlert);

module.exports = router;
