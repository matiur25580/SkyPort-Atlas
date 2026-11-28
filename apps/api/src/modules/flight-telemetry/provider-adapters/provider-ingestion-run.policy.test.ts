import { describe, expect, it } from 'vitest';
import { normalizeProviderFailureCode, summarizeProviderRun } from './provider-ingestion-run.policy.js';

describe('provider ingestion run policies', () => {
  it('summarizes a fully accounted successful batch', () => {
    expect(summarizeProviderRun({ status: 'succeeded', fetchedCount: 10, insertedCount: 7, duplicateCount: 2, rejectedCount: 1, retryCount: 0 })).toEqual({ processedCount: 10, accountingComplete: true, hasDataQualityExceptions: true, hasDuplicates: true, retrying: false });
  });
  it('does not expose a partial in-progress batch as fully accounted', () => {
    expect(summarizeProviderRun({ status: 'running', fetchedCount: 10, insertedCount: 3, duplicateCount: 0, rejectedCount: 0, retryCount: 1 }).accountingComplete).toBe(true);
  });
  it('normalizes known failure codes without exposing provider error text', () => {
    expect(normalizeProviderFailureCode(' provider_timeout ')).toBe('PROVIDER_TIMEOUT');
    expect(normalizeProviderFailureCode('token=secret-value')).toBe('UNKNOWN_PROVIDER_FAILURE');
    expect(normalizeProviderFailureCode(undefined)).toBe('UNKNOWN_PROVIDER_FAILURE');
  });
});
