# SkyPort Atlas

**Global International Aviation Operations & Flight Intelligence Platform**

SkyPort Atlas is an enterprise-oriented MERN + TypeScript platform for airport operations, airline coordination, passenger workflows, flight operations, and aviation intelligence.

> **Data integrity first:** provider-sourced, operator-entered, seeded, and simulated records are explicitly distinguishable. This repository does not claim live aircraft tracking or live airline/airport integrations unless a provider is configured and verified. It is not an air traffic control, collision-avoidance, dispatch-release, or flight-safety system.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/) [![Node](https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/) [![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)

## 1. Product vision

A unified operational workspace connecting airport teams, airline operations, passenger services, and the workflows that support international flight journeys.

**Target users**
- Airline operations: flight status, bookings, ticketing, crew, disruptions, telemetry observations.
- Airport operations: turnarounds, task readiness, resources, gates, baggage exceptions, operational alerts.
- Organization administrators: tenant setup, membership, permissions, and governance.
- Passengers: access to their own eligible booking, ticket, and check-in workflows.

## 2. Delivered platform capabilities

| Domain | Capability |
| --- | --- |
| Foundation | React + TypeScript + Vite, Express + TypeScript, MongoDB/Mongoose, shared contracts, validated config, Pino logging, Docker, CI |
| Airport & airline reference | Source-aware reference records, indexes, read APIs, curated importer |
| Aircraft & flight schedules | Aircraft and flight models, schedule validation, status history, search, provenance |
| Identity & tenancy | bcrypt, JWT, refresh rotation/revocation, organizations, memberships, RBAC, audit events |
| Flight operations | Tenant-owned operations, validated lifecycle transitions, append-only events |
| Booking & ticketing | Tenant seat inventory, booking holds, confirmation, ticket issuance, cancellation |
| Check-in & boarding | Passenger self-check-in, opaque boarding-pass references, staff boarding controls |
| Baggage | Tenant bag records, lifecycle events, persisted-record reconciliation |
| Crew | Crew records, assignments, lifecycle controls |
| Ground operations | Turnarounds, ground tasks, assignments, readiness summaries |
| Airport resources | Resource inventory and gate allocation workflows |
| Operations Control Center | Tenant-scoped persisted-record KPIs and upcoming-flight summary |
| Irregular operations | Disruption cases, affected booking references, recovery plans, resolution lifecycle |
| Notifications | Persisted tenant inbox, per-member read state, authenticated SSE updates |
| Flight telemetry | Tenant-scoped append-only observations, source classification, freshness, provider readiness |

## 3. Milestone 15 — Flight Telemetry & Intelligence

A provider-neutral integration foundation for future aircraft-position feeds, with secure observation capture and transparent freshness/provenance today.

**Included**
- Tenant-scoped observations linked to a flight operation in the same organization.
- Latitude/longitude validation; optional altitude, ground speed, heading, and on-ground state.
- Explicit `operator-entered` and `simulated` classifications.
- Source name and optional source record ID; unique partial index for source-level deduplication.
- Read-time freshness: `fresh`, `stale`, or `future-dated` (default 180-second freshness window).
- Paginated history, latest-observation lookup, provider-readiness reporting.
- Server-derived tenant scoping and permission-guarded routes. Passengers have no telemetry permissions.

### Telemetry API

All routes require bearer authentication, active organization membership, and the appropriate permission.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/v1/flight-telemetry` | Append an operator-entered or simulated observation |
| GET | `/api/v1/flight-telemetry` | Paginated history; filter by operation/classification |
| GET | `/api/v1/flight-telemetry/:operationId/latest` | Latest observation and freshness |
| GET | `/api/v1/flight-telemetry/provider-readiness` | Provider configuration status and stored counts |

Permissions: `telemetry:read`, `telemetry:ingest`. The current ingest endpoint rejects `provider-sourced`; that classification is reserved for a future verified provider adapter.

**Provider status:** no ADS-B, FlightAware, OpenSky, aviationstack, ACARS, airline DCS, or airport common-use provider is configured by this milestone. Provider credentials, licensing, attribution, quotas, polling, retries, and provider normalization remain future integration work. The readiness endpoint reports integrations as disabled.

## 4. Illustrative dashboard gallery

The 12 original concept boards below are **illustrative dashboard previews**, not screenshots captured from the running application and not live operational data. Flight numbers, metrics, map-like elements, and statuses are fictional placeholders. They communicate the intended product experience and are arranged in a single vertical column.

### 01 — Global Operations Command
An executive command view concept for network posture, movement volume, attention areas, and operational coordination.

<img src="docs/assets/dashboard/01-global-operations.svg" alt="Illustrative dashboard 01: Global Operations Command" width="100%" />

### 02 — Airport Operations Overview
A station-focused concept for terminal activity, airport status, capacity, and cross-team coordination.

<img src="docs/assets/dashboard/02-airport-operations.svg" alt="Illustrative dashboard 02: Airport Operations Overview" width="100%" />

### 03 — Flight Movement Intelligence
A flight-centric concept presenting movement stages, route context, schedule variance, and observation freshness.

<img src="docs/assets/dashboard/03-flight-movement.svg" alt="Illustrative dashboard 03: Flight Movement Intelligence" width="100%" />

### 04 — Flight Telemetry & Data Provenance
A tracking concept emphasizing source attribution, observation freshness, and the distinction between operator-entered, simulated, and future provider-sourced data.

<img src="docs/assets/dashboard/04-flight-telemetry.svg" alt="Illustrative dashboard 04: Flight Telemetry and Provenance" width="100%" />

### 05 — Airline Operations Workspace
A coordination concept for flight portfolio health, turnaround dependencies, disruption queues, and service delivery indicators.

<img src="docs/assets/dashboard/05-airline-operations.svg" alt="Illustrative dashboard 05: Airline Operations Workspace" width="100%" />

### 06 — Passenger Journey & Check-in
A passenger-service concept for booking readiness, check-in progress, boarding-pass issuance, and service exceptions.

<img src="docs/assets/dashboard/06-passenger-journey.svg" alt="Illustrative dashboard 06: Passenger Journey and Check-in" width="100%" />

### 07 — Baggage Tracking & Reconciliation
A baggage concept for recorded bag events, lifecycle distribution, exception queues, and reconciliation gaps.

<img src="docs/assets/dashboard/07-baggage-operations.svg" alt="Illustrative dashboard 07: Baggage Tracking and Reconciliation" width="100%" />

### 08 — Crew & Workforce Coordination
A workforce concept for crew assignment coverage, role readiness, duty allocation, and staffing visibility.

<img src="docs/assets/dashboard/08-crew-coordination.svg" alt="Illustrative dashboard 08: Crew and Workforce Coordination" width="100%" />

### 09 — Ground Handling & Turnaround
A turnaround concept for task sequencing, ownership, due-time pressure, blocked work, and administrative readiness summaries.

<img src="docs/assets/dashboard/09-ground-handling.svg" alt="Illustrative dashboard 09: Ground Handling and Turnaround" width="100%" />

### 10 — Airport Resources & Gate Allocation
A resource-planning concept for stands, gates, equipment availability, allocation windows, and resource conflicts.

<img src="docs/assets/dashboard/10-airport-resources.svg" alt="Illustrative dashboard 10: Airport Resources and Gate Allocation" width="100%" />

### 11 — Disruption & Recovery Control
An irregular-operations concept for disruption severity, affected booking references, investigation stages, and documented recovery plans.

<img src="docs/assets/dashboard/11-disruption-control.svg" alt="Illustrative dashboard 11: Disruption and Recovery Control" width="100%" />

### 12 — Notifications & Audit Trail
A governance concept for tenant-aware alerts, per-user acknowledgement, source context, and traceability.

<img src="docs/assets/dashboard/12-notifications-audit.svg" alt="Illustrative dashboard 12: Notifications and Audit Trail" width="100%" />

## 5. Technology stack

- **Frontend:** React, TypeScript, Vite, responsive CSS.
- **Backend:** Node.js, Express 5, TypeScript.
- **Database:** MongoDB, Mongoose, compound indexes, schema validation.
- **Identity:** bcrypt, JWT access tokens, refresh-token rotation/revocation, HttpOnly refresh cookie.
- **Authorization:** organization membership, tenant context, role-derived permissions.
- **Realtime:** authenticated Server-Sent Events for the notification inbox.
- **Validation:** Zod; **logging:** Pino; **quality:** ESLint, Prettier, Vitest, TypeScript, GitHub Actions.
- **Local infrastructure:** Docker and Docker Compose.

## 6. Repository structure

```text
apps/api/                 Express API, domain modules, services and models
apps/web/                 React application and operational workspace
packages/contracts/       Shared API and domain contracts
docs/architecture/        Architecture decisions and workflow documentation
docs/assets/dashboard/    12 illustrative dashboard concept boards
```

## 7. Local development

**Requirements:** Node.js 22+, npm 10+, Docker Engine/Desktop with Compose.

```bash
cp .env.example .env
docker compose up -d mongo redis
npm install
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000/api/v1
- Health: http://localhost:4000/api/v1/health

Set a unique `JWT_ACCESS_SECRET` of at least 32 characters and review all environment values before use. MongoDB transaction-backed workflows require a replica set or sharded cluster; standalone MongoDB is insufficient for those operations.

## 8. Quality checks

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run format:check
```

## 9. Security, tenancy & data integrity

- Tenant-owned records use the authenticated membership context; client-supplied organization IDs are not trusted.
- Permissions are derived from server-side organization roles.
- Passenger-facing access is narrower than operational access.
- Operational lifecycle changes use explicit transition rules and append-only event records where implemented.
- Telemetry observations are append-only and must belong to a flight operation in the active tenant.
- Source classification and freshness are first-class metadata.
- Passenger, staff, crew, booking, and manifest information is private operational data; demo data must be synthetic.

## 10. Current limitations & roadmap

**Not currently connected:** live ADS-B/aircraft-position feeds; ACARS; airline departure-control systems; airport common-use systems; baggage handling systems; live weather/NOTAM/A-CDM; fuel, ramp-sensor, and maintenance integrations; email/SMS/push delivery; shared Redis pub/sub for multi-instance notification fan-out.

**Not safety-certified functionality:** air traffic control, collision avoidance, dispatch release, airworthiness, regulatory compliance, or safety-critical decision support. Check-in/boarding is not synchronized with airline DCS, airport common-use systems, gate scanners, or regulatory identity verification.

**Potential next increments**
1. Connect a licensed aircraft-position provider through a verified adapter with provenance and attribution.
2. Add Redis/BullMQ ingestion workers, retry/backoff, dead-letter handling, and provider quota controls.
3. Add telemetry anomaly detection, route-deviation context, and historical playback with confidence/freshness semantics.
4. Add configurable analytics, operational exports, and audit search.
5. Add replica-set integration tests for transaction workflows and cross-tenant isolation.

## 11. Documentation

- [Architecture overview](docs/architecture/overview.md)
- [Identity and access](docs/architecture/identity-and-access.md)
- [Flight operations](docs/architecture/flight-operations.md)
- [Operations Control Center](docs/architecture/operations-control-center.md)
- [Notification center](docs/architecture/realtime-notification-center.md)
- [Flight telemetry intelligence](docs/architecture/flight-telemetry-intelligence.md)
- [Local development](docs/operations/local-development.md)

## 12. Project status

SkyPort Atlas is an actively developed portfolio-grade platform with enterprise workflow foundations. A module or API does not imply integration with an external aviation operator or certification for operational deployment. Review architecture notes and limitations before using features outside a controlled development/demo environment.

## License

No license has been selected. All rights reserved until the repository owner adds a license.
