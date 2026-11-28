import { describe, expect, it } from 'vitest';
import { buildProviderIdempotencyKey, getProviderRetryDecision, isProviderTimestampAcceptable } from './provider-adapter.policy.js';

describe('provider ingestion policies', () => {
  it('retries rate limits with a bounded Retry-After delay', () => {
    expect(getProviderRetryDecision({ attempt: 2, statusCode: 429, retryAfterMs: 90_000 })).toEqual({
      retry: true, delayMs: 60_000, reason: 'provider-rate-limit',
    });
  });
  it('does not retry permanent client errors', () => {
    expect(getProviderRetryDecision({ attempt: 1, statusCode: 401 })).toMatchObject({ retry: false, reason: 'non-retryable-provider-response' });
  });
  it('stops after the configured attempt limit', () => {
    expect(getProviderRetryDecision({ attempt: 5, statusCode: 503 })).toMatchObject({ retry: false, reason: 'retry-limit-reached' });
  });
  it('uses a stable provider-scoped idempotency key', () => {
    expect(buildProviderIdempotencyKey(' OpenSky ', ' record-42 ')).toBe('opensky:record-42');
  });
  it('rejects future-dated provider observations beyond allowed clock skew', () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    expect(isProviderTimestampAcceptable(new Date(now.getTime() + 31_000), now)).toBe(false);
  });
});
