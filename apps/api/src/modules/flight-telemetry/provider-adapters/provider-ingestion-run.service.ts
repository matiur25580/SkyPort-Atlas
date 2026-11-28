import { z } from 'zod';
import { ProviderIngestionRun, providerRunStatuses, providerRunTriggers } from './provider-ingestion-run.model.js';
import { normalizeProviderFailureCode } from './provider-ingestion-run.policy.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i);
const createRunSchema = z.object({
  organizationId: objectIdSchema,
  providerId: z.string().trim().min(1).max(120),
  operationId: objectIdSchema.optional(),
  correlationId: z.string().trim().min(1).max(120),
  trigger: z.enum(providerRunTriggers),
  status: z.enum(providerRunStatuses),
  startedAt: z.coerce.date(),
  finishedAt: z.coerce.date().optional(),
  fetchedCount: z.number().int().nonnegative().default(0),
  insertedCount: z.number().int().nonnegative().default(0),
  duplicateCount: z.number().int().nonnegative().default(0),
  rejectedCount: z.number().int().nonnegative().default(0),
  retryCount: z.number().int().nonnegative().default(0),
  failureCode: z.string().optional(),
});

export async function recordProviderIngestionRun(input: z.input<typeof createRunSchema>) {
  const parsed = createRunSchema.parse(input);
  const { failureCode, ...safeInput } = parsed;
  return ProviderIngestionRun.create({
    ...safeInput,
    providerId: parsed.providerId.toLowerCase(),
    ...(failureCode ? { failureCode: normalizeProviderFailureCode(failureCode) } : {}),
  });
}

export async function listProviderIngestionRuns(input: {
  organizationId: string;
  providerId?: string;
  status?: (typeof providerRunStatuses)[number];
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = { organizationId: input.organizationId };
  if (input.providerId) filter.providerId = input.providerId.toLowerCase();
  if (input.status) filter.status = input.status;
  const skip = (input.page - 1) * input.limit;
  const [items, total] = await Promise.all([
    ProviderIngestionRun.find(filter).sort({ startedAt: -1, _id: -1 }).skip(skip).limit(input.limit).lean(),
    ProviderIngestionRun.countDocuments(filter),
  ]);
  return {
    items,
    pagination: { page: input.page, limit: input.limit, total, totalPages: Math.ceil(total / input.limit) },
  };
}
