/* ------------------------------------------------------------------ *
 *  Exception Ticket model (Control Tower integration)                  *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const exceptionSchema = new Schema({
  exceptionId:    { type: String, required: true, unique: true, index: true },
  hubId:          { type: String, required: true, index: true },
  relatedAlertId: { type: String, index: true },
  relatedZoneId:  { type: String },
  impactedLotIds: [{ type: String }],
  ownerId:        { type: Schema.Types.ObjectId, ref: 'User' },
  ownerName:      String,

  description: String,
  sla:         { type: Number },           // minutes to resolve
  slaDeadline: Date,
  status:      { type: String, enum: ['open', 'in_progress', 'resolved', 'expired'], default: 'open' },

  evidenceRef: {
    tempGraph:      String,   // URL / ref to generated chart
    doorEvents:     [Schema.Types.Mixed],
    powerEvents:    [Schema.Types.Mixed],
    operatorActions:[Schema.Types.Mixed],
  },

  createdAt:  { type: Date, default: Date.now },
  resolvedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('Exception', exceptionSchema);
