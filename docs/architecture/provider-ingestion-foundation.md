# Licensed Aviation Provider Ingestion Foundation

## Purpose

This milestone establishes a provider-neutral boundary for future licensed
aircraft-position integrations. It does not activate an external provider or
claim live flight tracking.

## Adapter contract

A provider adapter implements `FlightPositionProviderAdapter` and returns a
normalized batch containing provider identity, fetch time, source record IDs,
observation timestamps, coordinates, and optional measurements. Adapter
implementations must not leak provider-specific payloads into domain services.

The normalized Zod schema rejects unknown fields, invalid coordinates,
out-of-range measurements, oversized batches, and malformed identifiers.
Batches are capped at 1,000 observations.

## Reliability policies

- Provider-scoped idempotency keys use the normalized provider ID and source
  record ID.
- Retry policy retries transient failures, HTTP 408, HTTP 429, and server
  failures; permanent 4xx responses are not retried.
- Exponential backoff is bounded; a provider Retry-After value is respected
  within the configured maximum.
- Future-dated observations beyond the allowed clock skew are rejected.
- Provider cursors are opaque and length-limited by the batch contract.

## Security and operations boundary

No arbitrary URL fetcher, user-supplied endpoint, provider secret, credential
storage, or scheduled worker is enabled by this milestone. Provider adapters
must be implemented against a reviewed provider's documented API, licensing,
attribution, rate limits, and credential requirements before activation.
Credentials must be injected through a secret manager or deployment secrets,
never committed to source control or exposed to the browser.

## Current status

No ADS-B, OpenSky, FlightAware, aviationstack, ACARS, airline DCS, or airport
common-use integration is configured. Existing telemetry ingest remains
operator-entered or simulated. The adapter contract and deterministic
validation/retry policies are tested independently and are not a live feed.
