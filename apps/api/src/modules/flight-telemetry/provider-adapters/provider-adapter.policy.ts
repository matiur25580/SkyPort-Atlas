export type RetryDecision = { retry: boolean; delayMs: number; reason: string };

export function getProviderRetryDecision(input: {
  attempt: number;
  statusCode?: number;
  retryAfterMs?: number;
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}): RetryDecision {
  const maxAttempts = input.maxAttempts ?? 5;
  const baseDelayMs = input.baseDelayMs ?? 1_000;
  const maxDelayMs = input.maxDelayMs ?? 60_000;
  if (input.attempt >= maxAttempts) {
    return { retry: false, delayMs: 0, reason: 'retry-limit-reached' };
  }
  const status = input.statusCode;
  if (status !== undefined && status !== 408 && status !== 429 && status < 500) {
    return { retry: false, delayMs: 0, reason: 'non-retryable-provider-response' };
  }
  const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, input.attempt - 1));
  const requested = input.retryAfterMs;
  return {
    retry: true,
    delayMs: Math.min(maxDelayMs, Math.max(exponential, requested ?? 0)),
    reason: status === 429 ? 'provider-rate-limit' : 'transient-provider-failure',
  };
}

export function buildProviderIdempotencyKey(provider: string, sourceRecordId: string): string {
  return provider.trim().toLowerCase() + ':' + sourceRecordId.trim();
}

export function isProviderTimestampAcceptable(observedAt: Date, now = new Date(), maxFutureSkewMs = 30_000): boolean {
  return Number.isFinite(observedAt.getTime()) && observedAt.getTime() <= now.getTime() + maxFutureSkewMs;
}
