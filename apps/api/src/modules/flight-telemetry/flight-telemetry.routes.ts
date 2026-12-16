import { Router } from 'express';
import { z } from 'zod';
import { requirePermission } from '../identity/auth.middleware.js';
import { listProviderIngestionRuns } from './provider-adapters/provider-ingestion-run.service.js';
import { getFlightTelemetryInsights, getLatestFlightTelemetry, getTelemetryProviderReadiness, listFlightTelemetry, recordFlightTelemetry } from './flight-telemetry.service.js';
import { createTelemetrySchema, telemetryIdSchema, telemetryListQuerySchema } from './flight-telemetry.validation.js';

const providerRunQuerySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), providerId: z.string().trim().min(1).max(120).optional(), status: z.enum(['queued', 'running', 'succeeded', 'partial', 'failed', 'skipped']).optional() });
export const flightTelemetryRouter = Router();

flightTelemetryRouter.get('/provider-readiness', requirePermission('telemetry:read'), async (req, res, next) => {
  if (!req.tenant) { res.status(401).json({ success: false, error: { code: 'TENANT_CONTEXT_REQUIRED', message: 'An active organization context is required.' } }); return; }
  try { res.json({ success: true, data: await getTelemetryProviderReadiness(req.tenant.organizationId) }); } catch (error) { next(error); }
});

flightTelemetryRouter.get('/provider-runs', requirePermission('telemetry:read'), async (req, res, next) => {
  const parsed = providerRunQuerySchema.safeParse(req.query);
  if (!parsed.success || !req.tenant) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid provider run query.' } }); return; }
  try {
    const data = await listProviderIngestionRuns({ ...parsed.data, organizationId: req.tenant.organizationId });
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

flightTelemetryRouter.post('/', requirePermission('telemetry:ingest'), async (req, res, next) => {
  const parsed = createTelemetrySchema.safeParse(req.body);
  if (!parsed.success || !req.tenant || !req.auth) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid flight telemetry observation.' } }); return; }
  if (parsed.data.observedAt.getTime() > Date.now() + 30_000) { res.status(400).json({ success: false, error: { code: 'INVALID_OBSERVATION_TIME', message: 'Observation time cannot be more than 30 seconds in the future.' } }); return; }
  try {
    const record = await recordFlightTelemetry({ ...parsed.data, organizationId: req.tenant.organizationId, userId: req.auth.userId });
    if (!record) { res.status(404).json({ success: false, error: { code: 'TRACKABLE_OPERATION_NOT_FOUND', message: 'A trackable flight operation in this organization was not found.' } }); return; }
    res.status(201).json({ success: true, data: record });
  } catch (error) {
    if (error instanceof Error && error.name === 'MongoServerError' && 'code' in error && error.code === 11000) { res.status(409).json({ success: false, error: { code: 'DUPLICATE_SOURCE_RECORD', message: 'This source record has already been ingested.' } }); return; }
    next(error);
  }
});

flightTelemetryRouter.get('/', requirePermission('telemetry:read'), async (req, res, next) => {
  const parsed = telemetryListQuerySchema.safeParse(req.query);
  if (!parsed.success || !req.tenant) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid telemetry query.' } }); return; }
  try { res.json({ success: true, data: await listFlightTelemetry({ ...parsed.data, organizationId: req.tenant.organizationId }) }); } catch (error) { next(error); }
});

flightTelemetryRouter.get('/:operationId/insights', requirePermission('telemetry:read'), async (req, res, next) => {
  const parsed = telemetryIdSchema.safeParse(req.params.operationId);
  if (!parsed.success || !req.tenant) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid operation ID.' } }); return; }
  try { const data = await getFlightTelemetryInsights(req.tenant.organizationId, parsed.data); if (!data) { res.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Flight operation was not found.' } }); return; } res.json({ success: true, data }); } catch (error) { next(error); }
});

flightTelemetryRouter.get('/:operationId/latest', requirePermission('telemetry:read'), async (req, res, next) => {
  const parsed = telemetryIdSchema.safeParse(req.params.operationId);
  if (!parsed.success || !req.tenant) { res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid operation ID.' } }); return; }
  try { const data = await getLatestFlightTelemetry(req.tenant.organizationId, parsed.data); if (!data) { res.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Flight operation was not found.' } }); return; } res.json({ success: true, data }); } catch (error) { next(error); }
});
