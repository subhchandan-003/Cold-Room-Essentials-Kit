/* ------------------------------------------------------------------ *
 *  Zone Rollup model (pre-aggregated for dashboards)                   *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const zoneRollupSchema = new Schema({
  hubId:      { type: String, required: true },
  zoneId:     { type: String, required: true },
  timeBucket: { type: Date, required: true },         // start of the bucket (e.g. hour)
  granularity:{ type: String, enum: ['5min', 'hour', 'day'], default: 'hour' },

  avgTemp:    Number,
  maxTemp:    Number,
  minTemp:    Number,
  avgHumidity:Number,
  maxHumidity:Number,
  minHumidity:Number,
  doorOpenCount:   { type: Number, default: 0 },
  doorOpenMinutes: { type: Number, default: 0 },
  powerOutCount:   { type: Number, default: 0 },
  powerOutMinutes: { type: Number, default: 0 },
  readingCount:    { type: Number, default: 0 },
}, { timestamps: true });

zoneRollupSchema.index({ hubId: 1, zoneId: 1, timeBucket: -1 });
zoneRollupSchema.index({ zoneId: 1, timeBucket: -1 });

module.exports = mongoose.model('ZoneRollup', zoneRollupSchema);
