# Flight Schedule and Operations Domain

## Scope

Milestone 3 introduces aircraft reference records, flight schedule instances, operational status values, and read-only flight query APIs. The domain builds on the airport and airline reference collections from Milestone 2.

## Domain relationships

- An airline operates a flight number.
- Each flight instance references one origin airport and one destination airport.
- An aircraft assignment is optional until an operator/provider supplies it.
- A flight instance is date-specific; airline + flight number + scheduled departure instant is unique.
- Status history is represented as separate immutable event records linked to a flight.

## Time handling

All schedule instants are stored as BSON dates and represented as UTC instants. API query boundaries accept ISO-compatible date values. Localized display and recurring schedule rules must use the origin/destination airport IANA timezone once that field is populated from a documented source. A missing timezone is not guessed.

## Status lifecycle

Supported status vocabulary: scheduled, boarding, departed, in_air, landed, delayed, cancelled. This milestone stores the current status and provides a status-event model for append-only history. It does not expose status mutation endpoints: authentication, organization ownership, RBAC, and audited operator identity must exist before operational writes are enabled.

## Data provenance

Every aircraft and flight record requires a dataClassification value:

- provider-sourced: retrieved from an identified aviation data provider.
- operator-entered: supplied by an authenticated operator workflow.
- seeded: inserted from a controlled fixture or import.
- simulated: generated for demonstration only.

Optional source name, source record identifier, source URL, and observation timestamp preserve provenance. Simulated and seeded records must not be described as live flight activity. No flight fixtures are inserted by this milestone, and no live tracking/telemetry is inferred from schedule records.

## API

- GET /api/v1/flights: paginated search by flight number, origin IATA, destination IATA, airline IATA, status, and UTC departure window.
- GET /api/v1/flights/:flightId: flight details with populated reference summaries.
- GET /api/v1/flights/:flightId/status-history: ordered status event history.

All endpoints are read-only. Page size is capped at 100. Unknown reference-code filters return an empty page.

## Persistence and indexes

- Unique aircraft registration.
- Unique flight instance key: airline, flight number, scheduled departure instant.
- Departure-time/status, origin/departure, destination/arrival, aircraft/departure, and provenance indexes.
- Status event history indexed by flight and event time.

The API does not claim the database contains 3,000 live or verified flights. Dataset acquisition/import is a separate controlled task that must document licensing, coverage, refresh cadence, and data quality.
