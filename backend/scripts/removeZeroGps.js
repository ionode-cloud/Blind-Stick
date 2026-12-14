require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const SensorData = require('../models/SensorData');
const EmergencyAlert = require('../models/EmergencyAlert');

async function removeZeroGpsRecords() {
  await connectDB();

  const docs = await SensorData.find({ latitude: 0, longitude: 0 })
    .select('_id')
    .lean();

  if (docs.length === 0) {
    console.log('No records found with latitude: 0 and longitude: 0.');
    await disconnectDB();
    return;
  }

  const ids = docs.map((d) => d._id);
  const [sensorResult, alertResult] = await Promise.all([
    SensorData.deleteMany({ _id: { $in: ids } }),
    EmergencyAlert.deleteMany({ sensorRecordId: { $in: ids } }),
  ]);

  console.log(
    `Removed ${sensorResult.deletedCount} sensor record(s) and ${alertResult.deletedCount} linked alert(s) with (0, 0) GPS coordinates.`
  );

  await disconnectDB();
}

removeZeroGpsRecords().catch((err) => {
  console.error('Cleanup failed:', err.message);
  process.exit(1);
});
