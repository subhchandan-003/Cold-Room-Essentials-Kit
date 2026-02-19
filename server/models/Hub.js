/* ------------------------------------------------------------------ *
 *  Hub model                                                           *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const escalationContactSchema = new Schema({
  role:    { type: String, enum: ['operator', 'supervisor', 'regional_ops'], required: true },
  name:    { type: String, required: true },
  phone:   { type: String },
  email:   { type: String },
  userId:  { type: Schema.Types.ObjectId, ref: 'User' },
}, { _id: false });

const hubSchema = new Schema({
  hubId:             { type: String, required: true, unique: true, index: true },
  name:              { type: String, required: true },
  location: {
    region:    String,
    district:  String,
    village:   String,
    lat:       Number,
    lng:       Number,
  },
  iotStatus:          { type: String, enum: ['pending', 'commissioning', 'live', 'offline'], default: 'pending' },
  commissionedAt:     Date,
  coldRoomZones:      [{ type: String }],
  escalationContacts: [escalationContactSchema],
}, { timestamps: true });

module.exports = mongoose.model('Hub', hubSchema);
