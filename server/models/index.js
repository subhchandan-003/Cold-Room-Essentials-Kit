/* Model barrel file */
module.exports = {
  Hub:              require('./Hub'),
  ColdRoomZone:     require('./ColdRoomZone'),
  Device:           require('./Device'),
  SensorReading:    require('./SensorReading'),
  ZoneRollup:       require('./ZoneRollup'),
  Alert:            require('./Alert'),
  AlertAction:      require('./AlertAction'),
  Exception:        require('./Exception'),
  AuditEvent:       require('./AuditEvent'),
  User:             require('./User'),
  CommissioningLog: require('./CommissioningLog'),
};
