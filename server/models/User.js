/* ------------------------------------------------------------------ *
 *  User model (operators, supervisors, technicians, regional ops)      *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const { Schema } = mongoose;

const userSchema = new Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role:     { type: String, enum: ['operator', 'supervisor', 'technician', 'regional_ops', 'admin'], default: 'operator' },
  hubIds:   [{ type: String }],           // hubs this user can access
  phone:    String,
  active:   { type: Boolean, default: true },
}, { timestamps: true });

/* Hash password before save */
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

/* Instance method to verify password */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
