export type ProviderRunStatus = 'queued' | 'running' | 'succeeded' | 'partial' | 'failed' | 'skipped';

export function summarizeProviderRun(input: { status: ProviderRunStatus; fetchedCount: number; insertedCount: number; duplicateCount: number; rejectedCount: number; retryCount: number }) {
  const processedCount = input.insertedCount + input.duplicateCount + input.rejectedCount;
  return {
    processedCount,
    accountingComplete: input.status === 'running' || processedCount === input.fetchedCount,
    hasDataQualityExceptions: input.rejectedCount > 0,
    hasDuplicates: input.duplicateCount > 0,
    retrying: input.retryCount > 0,
  };
}

const safeFailureCodes = new Set(['PROVIDER_TIMEOUT', 'PROVIDER_RATE_LIMITED', 'PROVIDER_UNAVAILABLE', 'PROVIDER_AUTH_FAILED', 'PROVIDER_RESPONSE_INVALID', 'PROVIDER_QUOTA_EXCEEDED', 'PROVIDER_CONFIGURATION_MISSING', 'INGESTION_PERSISTENCE_FAILED', 'UNKNOWN_PROVIDER_FAILURE']);

export function normalizeProviderFailureCode(value: unknown): string {
  if (typeof value !== 'string') return 'UNKNOWN_PROVIDER_FAILURE';
  const normalized = value.trim().toUpperCase();
  return safeFailureCodes.has(normalized) ? normalized : 'UNKNOWN_PROVIDER_FAILURE';
}
