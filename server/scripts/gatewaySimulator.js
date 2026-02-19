/* ------------------------------------------------------------------ *
 *  Gateway Simulator — sends fake telemetry every N seconds            *
 *  Usage: GATEWAY_TOKEN=xxx node server/scripts/gatewaySimulator.js    *
 * ------------------------------------------------------------------ */
require('dotenv').config();
const axios = require('axios');

const API_URL       = process.env.API_URL || 'http://localhost:5000';
const GATEWAY_TOKEN = process.env.GATEWAY_TOKEN;
const INTERVAL_SEC  = parseInt(process.env.SIM_INTERVAL_SEC, 10) || 10;

if (!GATEWAY_TOKEN) {
  console.error('Set GATEWAY_TOKEN env var. Run `npm run seed` first and copy the gateway token.');
  process.exit(1);
}

/* ── Device map (must match seed data) ────────────────────────────── */
const DEVICES = {
  'HUB-001-TEMP-A1': { metric: 'temperature', zone: 'A' },
  'HUB-001-TEMP-B1': { metric: 'temperature', zone: 'B' },
  'HUB-001-HUM-A1':  { metric: 'humidity',    zone: 'A' },
  'HUB-001-HUM-B1':  { metric: 'humidity',    zone: 'B' },
  'HUB-001-DOOR-A1': { metric: 'door',        zone: 'A' },
  'HUB-001-DOOR-B1': { metric: 'door',        zone: 'B' },
  'HUB-001-PWR-01':  { metric: 'power',       zone: 'A' },
};

/* ── State ────────────────────────────────────────────────────────── */
let tick = 0;
let baseTemp = { A: 2.5, B: 3.0 };
let doorOpen = { A: false, B: false };
let powerOn  = true;

/* ── Simulate anomalies on schedule ───────────────────────────────── */
function buildReadings() {
  tick++;
  const readings = [];
  const now = new Date().toISOString();

  for (const [deviceId, meta] of Object.entries(DEVICES)) {
    let value;
    if (meta.metric === 'temperature') {
      // Slight random wobble
      const wobble = (Math.random() - 0.5) * 0.6;
      // Simulate slow drift every 30 ticks (excursion scenario)
      const driftBoost = tick > 30 && tick < 45 && meta.zone === 'A' ? 0.3 * (tick - 30) : 0;
      value = parseFloat((baseTemp[meta.zone] + wobble + driftBoost).toFixed(2));
    } else if (meta.metric === 'humidity') {
      value = parseFloat((90 + (Math.random() - 0.5) * 4).toFixed(1));
    } else if (meta.metric === 'door') {
      // Simulate door open every 20 ticks for zone A
      if (tick % 20 === 0 && meta.zone === 'A') doorOpen.A = true;
      if (tick % 20 === 3 && meta.zone === 'A') doorOpen.A = false;
      value = doorOpen[meta.zone];
    } else if (meta.metric === 'power') {
      // Simulate brief power loss at tick 50
      if (tick === 50) powerOn = false;
      if (tick === 53) powerOn = true;
      value = powerOn;
    }

    readings.push({ deviceId, metric: meta.metric, value, timestamp: now });
  }

  return readings;
}

/* ── Main loop ────────────────────────────────────────────────────── */
async function send() {
  const readings = buildReadings();
  try {
    const { data } = await axios.post(
      `${API_URL}/api/telemetry/ingest`,
      { readings },
      { headers: { 'x-device-token': GATEWAY_TOKEN } },
    );
    console.log(`[tick ${tick}] sent ${readings.length} readings → inserted ${data.data?.inserted}, errors ${data.data?.errors?.length || 0}`);
  } catch (err) {
    console.error(`[tick ${tick}] error:`, err.response?.data?.message || err.message);
  }
}

console.log(`Gateway simulator started — sending every ${INTERVAL_SEC}s to ${API_URL}`);
setInterval(send, INTERVAL_SEC * 1000);
send(); // first tick immediately
