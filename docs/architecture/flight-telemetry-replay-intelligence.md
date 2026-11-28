# Flight Telemetry Replay & Data-quality Intelligence

## Purpose

Milestone 16 adds a deterministic, explainable review of stored telemetry
observations. It orders a flight's observations chronologically and reports
potential data-quality signals for operator investigation.

## Signals

- Implausible position-derived speed: great-circle distance between consecutive
  points implies more than 750 knots.
- Reported-speed mismatch: position-derived speed differs from a supplied
  ground speed by more than 250 knots, when derived speed exceeds 80 knots.
- Altitude discontinuity: altitude changes by more than 12,000 feet per minute.
- Observation gap: consecutive observations are more than 15 minutes apart.

Thresholds are explicit heuristics, not aviation performance envelopes or safety
rules. Signals can be caused by sparse sampling, timestamp error, coordinate
error, simulation, or source differences. They do not establish a real aircraft
anomaly.

## API

- GET `/api/v1/flight-telemetry/:operationId/insights` — tenant-scoped
  chronological points, signal list, and summary. Requires `telemetry:read`.

## Provenance and limitations

Each returned point retains its original classification and source metadata.
The endpoint analyzes stored operator-entered or simulated records; it does
not fetch external aircraft feeds, infer flight safety, predict incidents, or
issue operational instructions. It is a review aid for data quality only.
