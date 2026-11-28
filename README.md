# SkyPort Atlas

**Global International Aviation Operations & Flight Intelligence Platform**

SkyPort Atlas is an enterprise-oriented MERN platform for major international airports, international flight operations, passenger services, airport workforce, and aviation intelligence.

> **Data integrity:** verified provider data, operator-entered records, seeded fixtures, and simulated demonstrations must remain distinguishable. Simulated telemetry is never presented as live aircraft data.

## Milestone 1 — Foundation

- React + TypeScript + Vite web application
- Node.js + Express + TypeScript API
- MongoDB/Mongoose connection boundary and readiness endpoint
- Zod environment validation, centralized errors, and structured logging
- Helmet security headers, explicit CORS, and bounded request bodies
- Shared API contracts, API versioning, API tests, Docker, and GitHub Actions CI

## Milestone 2 — Airport and Airline Reference Data

- Airport and airline Mongoose models with unique code, compound, text, and geospatial indexes.
- Validated, read-only, paginated airport and airline reference APIs.
- Source-backed airport importer for a curated shortlist of 100+ major international gateway candidates.
- Source provenance, snapshot timestamps, license notes, and verification status.
- Initial manually curated airline shortlist explicitly marked for verification.

See docs/architecture/reference-data.md for source limitations and import instructions.

## Milestone 3 — Aircraft and Flight Schedule Operations

- Aircraft reference records with registration uniqueness, type, capacity, operator, and provenance.
- Flight schedule records linked to airline, aircraft, origin airport, and destination airport.
- UTC schedule instants, schedule integrity checks, operational statuses, and indexed query paths.
- Append-only status-event data model for traceable status history.
- Read-only, validated, paginated flight search and detail/status-history APIs.
- Explicit provenance classification: provider-sourced, operator-entered, seeded, or simulated.

This milestone does not invent flight schedules or claim live positions. Flight data is returned only after it is supplied through a controlled provider/operator integration or an explicitly classified fixture.

## Milestone 4 — Enterprise Authentication, Organizations, Tenant Isolation, and RBAC

- Password-hashed account registration and login with short-lived JWT access tokens.
- Opaque refresh-token hashing, rotation, reuse detection, session revocation, and HttpOnly refresh cookies.
- Organization creation, multi-organization memberships, and membership-scoped roles.
- Server-derived granular permissions and verified tenant context; organization IDs are never trusted as authorization.
- Append-only application audit events for identity and membership lifecycle actions.
- Protected organization member listing and assignment APIs.
- React sign-in/registration and active organization context.

See docs/architecture/identity-and-access.md for security boundaries and production follow-up requirements.

## Milestone 5 — Tenant-scoped Flight Operations

- Organization-owned flight operations wrap shared flight schedule references without mutating global reference data.
- All operational endpoints require a valid access token and verified organization membership; tenant IDs are never trusted from request bodies.
- RBAC gates operation reads, creation, and status transitions.
- Validated lifecycle transitions prevent invalid or backward flight-state changes.
- Append-only operational events record actor, tenant, status transition, note, and timestamp.
- Organization/flight uniqueness and tenant-scoped query indexes prevent duplicate or cross-tenant operational records.

See docs/architecture/flight-operations.md for API contracts, lifecycle rules, and transaction requirements.

## Milestone 6 — Passenger Booking, Seat Inventory & Ticketing (in progress)\n\nTenant-scoped inventory, 15-minute booking holds, operator confirmation, ticket issuance, cancellation, and append-only lifecycle events. Payments, check-in, seat maps, and external reservation-system integrations are not included. See docs/architecture/passenger-booking-ticketing.md.\n\n## Repository layout

```text
apps/
  api/                 Express API and domain modules
  web/                 React application
packages/
  contracts/           Shared API and domain contracts
docs/
  architecture/        Architecture overview and decision records
  operations/          Local development guidance
```

## Quick start

Requirements: Node.js 22+, npm 10+, Docker Compose (for local services).

```bash
cp .env.example .env
docker compose up -d mongo redis
npm install
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000/api/v1
- Health/readiness: http://localhost:4000/api/v1/health

Set JWT_ACCESS_SECRET to a unique random value of at least 32 characters before production use. See docs/architecture/identity-and-access.md.

## Quality commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run format:check
```

## Architecture principles

1. Keep domain rules out of HTTP route handlers.
2. Persist event instants in UTC; preserve each airport's IANA timezone for schedule rules and display.
3. Never trust client-supplied tenant identifiers for authorization.
4. Validate external input at API boundaries.
5. Keep audit history append-only where required.
6. Hide aviation providers behind adapters and retain source/freshness metadata.
7. Distinguish provider-sourced data from seeded and simulated data.
8. Protect passenger, staff, crew, booking, and operational records by role.

## Roadmap

- [x] Milestone 1: TypeScript monorepo, API/web shells, local infrastructure, CI baseline, documentation.
- [x] Milestone 2: Airport/airline reference data, schemas, indexes, and international airport dataset importer.
- [x] Milestone 3: Aircraft and flight schedule operations API foundation (PR #3 CI passed; awaiting merge).
- [x] Milestone 4: Authentication, organizations, tenant isolation, and RBAC (merged in PR #4).
- [ ] Milestone 5: Tenant-scoped flight operations, audited lifecycle transitions, and operator workflows (PR in progress).
- [ ] Milestone 6: Airport operations and workforce management.
- [ ] Milestone 7: Live flight tracking and map-provider integration.
- [ ] Milestone 8: Weather and aircraft telemetry integrations.
- [ ] Milestone 9: Analytics, security hardening, observability, and deployment.

## Data and safety boundaries

Airport and flight schedules require maintained, appropriately licensed sources or clearly labeled fixtures. Flight positions and aircraft telemetry require an authorized provider. Passenger, staff, crew, booking, fuel, and manifest data are private operational data; demo records must be synthetic. This platform is not an air traffic control or flight-safety system.

## License

No license has been selected. All rights reserved until the repository owner adds one.
