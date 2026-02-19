/* ------------------------------------------------------------------ *
 *  Commissioning Log model                                             *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const commissioningLogSchema = new Schema({
  hubId:    { type: String, required: true, index: true },
  technicianId: { type: Schema.Types.ObjectId, ref: 'User' },
  technicianName: String,
  status:   { type: String, enum: ['started', 'validation', 'door_test', 'power_test', 'completed', 'failed'], default: 'started' },
  checklist: {
    sensorsScanned:    { type: Boolean, default: false },
    validationPassed:  { type: Boolean, default: false },
    doorTestPassed:    { type: Boolean, default: false },
    powerTestPassed:   { type: Boolean, default: false },
  },
  validationWindow: {
    startedAt: Date,
    endedAt:   Date,
    result:    String,
  },
  notes:    String,
  startedAt:   { type: Date, default: Date.now },
  completedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('CommissioningLog', commissioningLogSchema);
