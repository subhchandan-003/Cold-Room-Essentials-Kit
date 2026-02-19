# Cold Room Essentials Kit

Minimum-viable cold-chain instrumentation that works in rural conditions. Sensors, rules, alerts, evidence — built on the MERN stack.

---

## Architecture

```
┌──────────────┐     ┌───────────────┐     ┌──────────────────┐
│  Sensors +   │────▶│  Express API  │────▶│  React Frontend  │
│  Gateway     │     │  (Port 5000)  │     │  (Port 3000)     │
└──────────────┘     └──────┬────────┘     └──────────────────┘
                            │
              ┌─────────────┼─────────────┐
              │             │             │
         ┌────▼───┐   ┌────▼───┐   ┌─────▼─────┐
         │MongoDB │   │ Redis  │   │  Bull      │
         │        │   │ Cache  │   │  Worker    │
         └────────┘   └────────┘   └───────────┘
```

### Backend (Node.js / Express)

| Module                | Purpose                                          |
|-----------------------|--------------------------------------------------|
| Device Registry       | Onboard sensors, commissioning flow              |
| Telemetry Ingestion   | Bulk ingest sensor readings, update zone state    |
| Rules Engine          | Evaluate excursion, drift, door, power, silence   |
| Alert Service         | Create/acknowledge/resolve alerts with SLAs       |
| Exception Service     | Auto-create exception tickets from critical alerts|
| Evidence Service      | Build exportable evidence packs per alert          |
| Notification Service  | Escalation ladder (L1→L2→L3)                     |
| Audit Service         | Immutable event log for compliance                |

### Frontend (React)

| Screen            | Purpose                                              |
|-------------------|------------------------------------------------------|
| Dashboard         | Network-wide hub health overview                     |
| Cold Room         | Zone grid with live temp, humidity, door, power       |
| Alerts Inbox      | Severity-sorted alerts with acknowledge/resolve flow  |
| Devices           | Sensor registry and health table                      |
| Exceptions        | Exception tickets with evidence linkage               |
| Evidence Pack     | Full evidence view: graph, events, actions, lots      |

---

## Quick Start

### Prerequisites

- Node.js ≥ 18
- MongoDB (local or Atlas)
- Redis (optional — needed for background worker)

### 1. Install dependencies

```bash
npm install
cd client && npm install && cd ..
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your MongoDB URI and Redis host if needed
```

### 3. Seed demo data

```bash
npm run seed
```

This creates:
- **Users:** admin@coldroom.dev / operator@coldroom.dev / supervisor@coldroom.dev (password: `password123`)
- **Hub:** Nashik Central Hub with 2 zones
- **Devices:** Gateway, temp sensors, humidity, door, power sensors
- Prints the **gateway token** — copy it for the simulator

### 4. Start the server

```bash
npm run server:dev
```

### 5. Start the rules worker (optional, needs Redis)

```bash
npm run worker:dev
```

### 6. Start the React frontend

```bash
npm run client
```

Or run everything together:

```bash
npm run dev
```

### 7. Simulate gateway telemetry

```bash
GATEWAY_TOKEN=<paste-token-from-seed> npm run simulate
```

The simulator sends fake sensor readings every 10 seconds, including:
- Normal temperature wobble
- Temperature drift excursion (ticks 30–45)
- Door open events (every 20 ticks)
- Power loss event (tick 50)

---

## API Reference

| Method | Endpoint                              | Auth       | Description                      |
|--------|---------------------------------------|------------|----------------------------------|
| POST   | `/api/auth/register`                  | —          | Register user                    |
| POST   | `/api/auth/login`                     | —          | Login, returns JWT               |
| GET    | `/api/hubs`                           | JWT        | List all hubs with health rollup |
| GET    | `/api/hubs/:hubId`                    | JWT        | Hub detail with zones            |
| POST   | `/api/hubs`                           | JWT+Admin  | Create hub                       |
| GET    | `/api/zones?hubId=xxx`                | JWT        | List zones for a hub             |
| GET    | `/api/zones/:zoneId`                  | JWT        | Zone detail                      |
| GET    | `/api/zones/:zoneId/readings`         | JWT        | Sensor readings with filters     |
| GET    | `/api/zones/:zoneId/rollups`          | JWT        | Aggregated rollups               |
| POST   | `/api/devices/hub-kit`                | JWT+Tech   | Commission a full hub kit        |
| POST   | `/api/devices`                        | JWT+Tech   | Register single device           |
| GET    | `/api/devices?hubId=xxx`              | JWT        | List devices                     |
| POST   | `/api/telemetry/ingest`               | DeviceToken| Ingest sensor readings batch     |
| GET    | `/api/alerts?hubId=xxx&status=open`   | JWT        | List alerts                      |
| POST   | `/api/alerts/:id/acknowledge`         | JWT        | Acknowledge with action          |
| POST   | `/api/alerts/:id/resolve`             | JWT        | Resolve alert                    |
| GET    | `/api/exceptions`                     | JWT        | List exception tickets           |
| GET    | `/api/evidence/:alertId`              | JWT        | Build evidence pack              |
| GET    | `/api/audit`                          | JWT+Sup    | Query audit trail                |

---

## Rules Engine

| Rule             | Trigger                                   | Severity  |
|------------------|------------------------------------------|-----------|
| Temp Excursion   | Temp > threshold for N consecutive mins   | Critical  |
| Slow Drift       | Rising rate > threshold °C/hour           | Warning   |
| Door Open        | Door open > N seconds                     | Warning   |
| Power Loss       | Mains absent detected                     | Critical  |
| Sensor Silent    | No readings for N minutes                 | Warning   |

### Escalation Ladder

1. **L1 (10 min):** Notify hub operator
2. **L2 (20 min):** Notify supervisor if not acknowledged
3. **L3 (45 min):** Notify regional ops, create exception ticket

---

## Database Collections

- `hubs` — Hub registry with escalation contacts
- `coldroomzones` — Zone config, targets, live snapshot
- `devices` — Sensor/gateway registry
- `sensorreadings` — Time-series telemetry (90-day TTL)
- `zonerollups` — Pre-aggregated dashboard data
- `alerts` — Rule-fired alerts with SLA tracking
- `alertactions` — Acknowledgement/resolution log
- `exceptions` — Exception tickets with evidence refs
- `auditevents` — Immutable audit trail
- `users` — Operators, supervisors, technicians
- `commissioninglogs` — Hub commissioning history

---

## Project Structure

```
├── server/
│   ├── config/         # App config, MongoDB, Redis connections
│   ├── middleware/      # Auth, error handler
│   ├── models/          # Mongoose schemas (11 collections)
│   ├── routes/          # Express REST endpoints
│   ├── services/        # Business logic layer
│   ├── workers/         # Bull queue background processor
│   ├── scripts/         # Seed data, gateway simulator
│   ├── utils/           # Logger, helpers
│   ├── socket.js        # Socket.IO setup
│   └── index.js         # Server entry point
├── client/
│   ├── public/
│   └── src/
│       ├── components/  # Sidebar, UIKit (pills, drawer, etc.)
│       ├── context/     # Auth context
│       ├── pages/       # Dashboard, ColdRoom, Alerts, Devices, etc.
│       ├── services/    # API client, socket client
│       ├── App.js
│       └── index.js
├── .env.example
└── package.json
```
