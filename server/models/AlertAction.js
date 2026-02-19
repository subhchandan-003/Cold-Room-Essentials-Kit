/* ------------------------------------------------------------------ *
 *  Alert Action model (acknowledgement / resolution log)               *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const alertActionSchema = new Schema({
  alertId:    { type: String, required: true, index: true },
  actorId:    { type: Schema.Types.ObjectId, ref: 'User' },
  actorName:  String,
  actionType: {
    type: String,
    enum: [
      'acknowledged',
      'door_closed',
      'moved_lots',
      'switched_backup_power',
      'called_technician',
      'needs_supervisor',
      'resolved',
      'escalated',
      'auto_escalated',
      'comment',
    ],
    required: true,
  },
  notes:     { type: String, maxlength: 1000 },
  timestamp: { type: Date, default: Date.now },
}, { timestamps: false });

module.exports = mongoose.model('AlertAction', alertActionSchema);
