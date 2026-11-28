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

See [reference-data architecture](docs/architecture/reference-data.md) for source limitations and import instructions.

## Milestone 3 — Aircraft and Flight Schedule Operations

- Aircraft reference records with registration uniqueness, type, capacity, operator, and provenance.
- Flight schedule records linked to airline, aircraft, origin airport, and destination airport.
- UTC schedule instants, schedule integrity checks, operational statuses, and indexed query paths.
- Append-only status-event data model for traceable status history.
- Read-only, validated, paginated flight search and detail/status-history APIs.
- Explicit provenance classification: provider-sourced, operator-entered, seeded, or simulated.

This milestone does not invent flight schedules or claim live positions. Flight data is returned only after it is supplied through a controlled provider/operator integration or an explicitly classified fixture. Status mutation endpoints are deferred until authentication, organization scoping, and RBAC are implemented.

## Repository layout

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
- [ ] Milestone 3: Aircraft and flight schedule operations API foundation (PR #3 validation in progress).
- [ ] Milestone 4: Authentication, organizations, tenant isolation, and RBAC.
- [ ] Milestone 5: Passenger, booking, ticket, check-in, and baggage workflows.
- [ ] Milestone 6: Airport operations and workforce management.
- [ ] Milestone 7: Live flight tracking and map-provider integration.
- [ ] Milestone 8: Weather and aircraft telemetry integrations.
- [ ] Milestone 9: Analytics, security hardening, observability, and deployment.

## Data and safety boundaries

Airport and flight schedules require maintained, appropriately licensed sources or clearly labeled fixtures. Flight positions and aircraft telemetry require an authorized provider. Passenger, staff, crew, booking, fuel, and manifest data are private operational data; demo records must be synthetic. This platform is not an air traffic control or flight-safety system.

## License

No license has been selected. All rights reserved until the repository owner adds one.
