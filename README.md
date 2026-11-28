# SkyPort Atlas

**Global International Aviation Operations & Flight Intelligence Platform**

SkyPort Atlas is an enterprise-oriented MERN platform for managing major international airports, international flight operations, passenger services, airport workforce, and aviation intelligence.

> **Data integrity principle:** the platform distinguishes verified provider data, operator-entered records, and simulated demonstration data. It never presents simulated telemetry as live aircraft data.

## Milestone 1 — Foundation

The initial foundation includes:
- React + TypeScript + Vite web application
- Node.js + Express + TypeScript API
- MongoDB/Mongoose connection boundary and readiness endpoint
- Environment validation, centralized errors, and structured logging
- Helmet security headers, explicit CORS, and bounded request bodies
- Shared API contracts, API versioning, and test baseline
- Dockerfiles, Docker Compose, GitHub Actions CI, and architecture docs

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
infra/                 Reserved for future infrastructure modules
```

## Quick start

Requirements: Node.js 22+, npm 10+, and Docker Compose (for local services).

```bash
cp .env.example .env
docker compose up -d mongo redis
npm install
npm run dev
```

- Web application: http://localhost:5173
- API root: http://localhost:4000/api/v1
- API health/readiness: http://localhost:4000/api/v1/health

The API validates environment configuration at startup and connects to MongoDB before accepting traffic. The readiness endpoint reports a degraded state while MongoDB is unavailable.

## Quality commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run format:check
```

## Architecture principles

1. Keep domain rules out of HTTP controllers and route handlers.
2. Persist event instants in UTC; preserve airport IANA timezones for schedule rules and display.
3. Never trust client-supplied tenant identifiers for authorization.
4. Validate all external input at API boundaries.
5. Keep audit and operational history append-only where the domain requires it.
6. Hide external aviation providers behind adapters and retain source/freshness metadata.
7. Clearly distinguish provider-sourced live data from seeded or simulated data.
8. Protect passenger, staff, crew, and operational records through role-based access.

## Delivery roadmap

- [x] Milestone 1: TypeScript monorepo foundation, API shell, web shell, local infrastructure, CI baseline, and documentation.
- [ ] Milestone 2: Airport/airline reference data, schemas, indexes, and international airport dataset.
- [ ] Milestone 3: Authentication, organizations, tenant isolation, and RBAC.
- [ ] Milestone 4: Aircraft and international flight domain.
- [ ] Milestone 5: Airport operations and flight schedules.
- [ ] Milestone 6: Passenger, booking, ticket, check-in, and baggage workflows.
- [ ] Milestone 7: Airport staff, pilots, and crew management.
- [ ] Milestone 8: Live flight tracking and map-provider integration.
- [ ] Milestone 9: Weather and aircraft telemetry integrations.
- [ ] Milestone 10: Analytics and administration.
- [ ] Milestone 11: Security hardening, observability, and deployment.

## Data and safety boundaries

Airport and flight schedules must come from maintained, appropriately licensed datasets/providers or clearly labeled fixtures. Flight positions and aircraft telemetry require an authorized provider. Passenger, staff, crew, booking, fuel, and manifest data are private operational data; demonstration records must be synthetic. This platform is not an air traffic control or flight-safety system.

## License

No license has been selected. All rights reserved until a license is added by the repository owner.
