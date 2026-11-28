# SkyPort Atlas

**Global International Aviation Operations & Flight Intelligence Platform**

SkyPort Atlas is an enterprise-oriented MERN + TypeScript platform for airport operations, flight operations, passenger services, airline coordination, and aviation intelligence.

> **Data integrity:** provider-sourced, operator-entered, seeded, and simulated data remain explicitly distinguishable. The platform does not present simulated telemetry as live aircraft data and is not an air traffic control or flight-safety system.

## Delivered milestones

- **Foundation:** React + TypeScript + Vite, Express + TypeScript, MongoDB/Mongoose, shared contracts, validated configuration, structured logging, Docker, and CI.
- **Airport and airline reference data:** source-aware airport/airline models, indexes, read APIs, and a curated airport importer.
- **Aircraft and flight schedules:** aircraft and flight reference models, schedule integrity, status history, search APIs, and provenance classification.
- **Enterprise identity and tenancy:** password hashing, JWT access tokens, refresh rotation/revocation, organizations, membership-scoped RBAC, and audit events.
- **Tenant flight operations:** organization-owned flight operations with validated status transitions and append-only event history.
- **Passenger booking and ticketing:** tenant seat inventory, booking holds, confirmation, ticket issuance, cancellation, and inventory reconciliation.
- **Baggage operations:** tenant-scoped bag records, lifecycle events, and persisted-record reconciliation.
- **Crew operations:** tenant crew records, assignments, and lifecycle controls.
- **Ground operations:** turnarounds, ground tasks, assignments, readiness summaries, and audited state transitions.
- **Airport resources and gate allocation:** tenant-scoped resource inventory and gate allocation workflows.
- **Operations Control Center:** tenant-scoped persisted-record KPIs and upcoming-flight dashboard with explicit non-live provenance.
- **Passenger check-in and boarding:** confirmed-booking check-in, one opaque boarding pass per issued ticket, staff boarding controls, and append-only check-in events.

## Passenger check-in and boarding API

All endpoints require authentication and verified organization membership.

- POST /api/v1/check-in/bookings/:bookingId/check-in
- GET /api/v1/check-in/bookings/:bookingId/boarding-passes
- GET /api/v1/check-in/bookings/:bookingId/check-in-events
- PATCH /api/v1/check-in/boarding-passes/:boardingPassId/board

Passengers can check in only their own confirmed bookings. Operational staff can assist with check-in; boarding is restricted to operational roles and requires the tenant flight operation to be in boarding status. See docs/architecture/passenger-check-in-boarding.md.

## Repository layout

- apps/api — Express API, domain services, and persistence models
- apps/web — React application
- packages/contracts — shared API and domain types
- docs/architecture — architecture and workflow documentation

## Quick start

Requirements: Node.js 22+, npm 10+, Docker Compose.

```bash
cp .env.example .env
docker compose up -d mongo redis
npm install
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000/api/v1
- Health: http://localhost:4000/api/v1/health

Set JWT_ACCESS_SECRET to a unique random value of at least 32 characters before production use. MongoDB transactions require a replica set or sharded cluster.

## Quality commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run format:check
```

## Data and safety boundaries

Aviation schedules require maintained, appropriately licensed sources or clearly labeled fixtures. Aircraft positions and telemetry require an authorized provider. Passenger, staff, crew, booking, and manifest data are private operational data; demo records must be synthetic. Check-in and boarding records are not synchronized with airline departure-control systems, airport common-use systems, gate scanners, or regulatory identity verification.

No license has been selected. All rights reserved until the repository owner adds one.
