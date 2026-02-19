/* ------------------------------------------------------------------ *
 *  Seed script — creates demo hub, zones, devices, and a user          *
 *  Usage: node server/scripts/seed.js                                  *
 * ------------------------------------------------------------------ */
require('dotenv').config();
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

async function seed() {
  await mongoose.connect(config.mongo.uri);
  console.log('Connected to MongoDB for seeding');

  const Hub           = require('../models/Hub');
  const ColdRoomZone  = require('../models/ColdRoomZone');
  const Device        = require('../models/Device');
  const User          = require('../models/User');

  /* ── Clear old data ─────────────────────────────────────────────── */
  await Hub.deleteMany({});
  await ColdRoomZone.deleteMany({});
  await Device.deleteMany({});
  await User.deleteMany({});

  /* ── Users ──────────────────────────────────────────────────────── */
  const admin = await User.create({
    name: 'Admin User', email: 'admin@coldroom.dev', password: 'password123', role: 'admin',
  });
  const operator = await User.create({
    name: 'Hub Operator', email: 'operator@coldroom.dev', password: 'password123', role: 'operator', hubIds: ['HUB-001'],
  });
  const supervisor = await User.create({
    name: 'Hub Supervisor', email: 'supervisor@coldroom.dev', password: 'password123', role: 'supervisor', hubIds: ['HUB-001'],
  });
  console.log('Users created: admin, operator, supervisor  (password: password123)');

  /* ── Hub ────────────────────────────────────────────────────────── */
  const hub = await Hub.create({
    hubId: 'HUB-001',
    name: 'Nashik Central Hub',
    location: { region: 'Maharashtra', district: 'Nashik', village: 'Deolali', lat: 19.95, lng: 73.8 },
    iotStatus: 'live',
    commissionedAt: new Date(),
    escalationContacts: [
      { role: 'operator',    name: operator.name,   email: operator.email,   userId: operator._id },
      { role: 'supervisor',  name: supervisor.name,  email: supervisor.email,  userId: supervisor._id },
      { role: 'regional_ops', name: admin.name,      email: admin.email,      userId: admin._id },
    ],
  });
  console.log('Hub created:', hub.hubId);

  /* ── Zones ──────────────────────────────────────────────────────── */
  const zoneA = await ColdRoomZone.create({
    zoneId: 'HUB-001-ZA', hubId: 'HUB-001', name: 'Zone A — Rack 1',
    capacity: 200, usedCapacity: 120,
    targetTempMin: 0, targetTempMax: 4,
    targetHumidityMin: 85, targetHumidityMax: 95,
    zoneQr: uuidv4(),
    currentTemp: 2.8, currentHumidity: 90, doorOpen: false, powerOn: true,
    healthStatus: 'normal',
  });
  const zoneB = await ColdRoomZone.create({
    zoneId: 'HUB-001-ZB', hubId: 'HUB-001', name: 'Zone B — Rack 2',
    capacity: 150, usedCapacity: 80,
    targetTempMin: 0, targetTempMax: 4,
    targetHumidityMin: 85, targetHumidityMax: 95,
    zoneQr: uuidv4(),
    currentTemp: 3.1, currentHumidity: 88, doorOpen: false, powerOn: true,
    healthStatus: 'normal',
  });

  await Hub.findOneAndUpdate({ hubId: 'HUB-001' }, { coldRoomZones: [zoneA.zoneId, zoneB.zoneId] });
  console.log('Zones created:', zoneA.zoneId, zoneB.zoneId);

  /* ── Devices ────────────────────────────────────────────────────── */
  const gatewayToken = uuidv4();
  const devices = [
    { deviceId: 'HUB-001-GW-01',   hubId: 'HUB-001', zoneId: null,           type: 'gateway',     serial: 'GW-0001', firmwareVersion: '1.0.0', token: gatewayToken, status: 'active' },
    { deviceId: 'HUB-001-TEMP-A1',  hubId: 'HUB-001', zoneId: 'HUB-001-ZA',  type: 'temperature', serial: 'TMP-A001', firmwareVersion: '2.1.0', token: uuidv4(), status: 'active' },
    { deviceId: 'HUB-001-TEMP-B1',  hubId: 'HUB-001', zoneId: 'HUB-001-ZB',  type: 'temperature', serial: 'TMP-B001', firmwareVersion: '2.1.0', token: uuidv4(), status: 'active' },
    { deviceId: 'HUB-001-HUM-A1',   hubId: 'HUB-001', zoneId: 'HUB-001-ZA',  type: 'humidity',    serial: 'HUM-A001', firmwareVersion: '1.2.0', token: uuidv4(), status: 'active' },
    { deviceId: 'HUB-001-HUM-B1',   hubId: 'HUB-001', zoneId: 'HUB-001-ZB',  type: 'humidity',    serial: 'HUM-B001', firmwareVersion: '1.2.0', token: uuidv4(), status: 'active' },
    { deviceId: 'HUB-001-DOOR-A1',  hubId: 'HUB-001', zoneId: 'HUB-001-ZA',  type: 'door',        serial: 'DOR-A001', firmwareVersion: '1.0.0', token: uuidv4(), status: 'active' },
    { deviceId: 'HUB-001-DOOR-B1',  hubId: 'HUB-001', zoneId: 'HUB-001-ZB',  type: 'door',        serial: 'DOR-B001', firmwareVersion: '1.0.0', token: uuidv4(), status: 'active' },
    { deviceId: 'HUB-001-PWR-01',   hubId: 'HUB-001', zoneId: 'HUB-001-ZA',  type: 'power',       serial: 'PWR-0001', firmwareVersion: '1.0.0', token: uuidv4(), status: 'active' },
  ];
  await Device.insertMany(devices);
  console.log(`${devices.length} devices created`);
  console.log(`\n  ✅ Gateway token for telemetry:  ${gatewayToken}\n`);

  await mongoose.disconnect();
  console.log('Seed complete!');
}

seed().catch((err) => { console.error(err); process.exit(1); });
