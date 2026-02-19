/* ------------------------------------------------------------------ *
 *  Sensor Reading model (time-series–friendly)                         *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const sensorReadingSchema = new Schema({
  hubId:     { type: String, required: true },
  zoneId:    { type: String, required: true },
  deviceId:  { type: String, required: true },
  metric:    { type: String, enum: ['temperature', 'humidity', 'door', 'power'], required: true },
  value:     { type: Schema.Types.Mixed, required: true },  // number for temp/humidity, boolean for door/power
  unit:      { type: String },                               // °C, %, bool
  timestamp: { type: Date, required: true, default: Date.now },
}, {
  timestamps: false,
  /* MongoDB time-series collection hint (Mongoose 8+). */
  timeseries: {
    timeField: 'timestamp',
    metaField: 'deviceId',
    granularity: 'minutes',
  },
  expireAfterSeconds: 90 * 24 * 60 * 60,   // auto-delete after 90 days
});

sensorReadingSchema.index({ hubId: 1, timestamp: -1 });
sensorReadingSchema.index({ zoneId: 1, timestamp: -1 });
sensorReadingSchema.index({ deviceId: 1, timestamp: -1 });

module.exports = mongoose.model('SensorReading', sensorReadingSchema);
