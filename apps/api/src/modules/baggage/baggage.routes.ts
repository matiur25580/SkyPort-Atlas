import { logger } from '../../config/logger.js';
import { publishNotification } from '../notifications/notification.service.js';
import { Router } from 'express';
import { requirePermission } from '../identity/auth.middleware.js';
import { changeBaggageStatus, createBaggage, getBaggage, getBaggageEvents, listBaggage, reconcileFlightBaggage } from './baggage.service.js';
import { baggageIdSchema, baggageListQuerySchema, baggageStatusSchema, createBaggageSchema } from './baggage.validation.js';

export const baggageRouter = Router();
baggageRouter.post('/', requirePermission('baggage:create'), async (request, response, next) => {
  const parsed = createBaggageSchema.safeParse(request.body);
  if (!parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid baggage input.', details: parsed.success ? undefined : parsed.error.flatten() } }); return; }
  try {
    const data = await createBaggage({ ...parsed.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!data) { response.status(404).json({ success: false, error: { code: 'FLIGHT_OPERATION_NOT_FOUND', message: 'An active tenant flight operation is required.' } }); return; }
    try { await publishNotification({ organizationId: request.tenant.organizationId, type: 'baggage_created', severity: 'info', title: 'Baggage record created', message: 'A baggage record was added to a tenant flight operation.', resourceType: 'baggage', resourceId: String((data as { _id: unknown })._id) }); }
    catch (error) { logger.warn({ err: error }, 'Could not persist baggage creation notification'); }
    response.status(201).json({ success: true, data });
  } catch (error) { if (error instanceof Error && error.name === 'BaggageAssociationError') { response.status(422).json({ success: false, error: { code: 'INVALID_BAGGAGE_ASSOCIATION', message: error.message } }); return; } next(error); }
});
baggageRouter.get('/', requirePermission('baggage:read'), async (request, response, next) => {
  const parsed = baggageListQuerySchema.safeParse(request.query);
  if (!parsed.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid baggage query.' } }); return; }
  try { response.json({ success: true, data: await listBaggage({ ...parsed.data, organizationId: request.tenant.organizationId }) }); }
  catch (error) { next(error); }
});
baggageRouter.get('/:baggageId/events', requirePermission('baggage:read'), async (request, response, next) => {
  const id = baggageIdSchema.safeParse(request.params.baggageId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid baggage ID.' } }); return; }
  try { const data = await getBaggageEvents(request.tenant.organizationId, id.data); if (!data) { response.status(404).json({ success: false, error: { code: 'BAGGAGE_NOT_FOUND', message: 'Baggage record not found.' } }); return; } response.json({ success: true, data }); }
  catch (error) { next(error); }
});
baggageRouter.get('/:baggageId', requirePermission('baggage:read'), async (request, response, next) => {
  const id = baggageIdSchema.safeParse(request.params.baggageId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid baggage ID.' } }); return; }
  try { const data = await getBaggage(request.tenant.organizationId, id.data); if (!data) { response.status(404).json({ success: false, error: { code: 'BAGGAGE_NOT_FOUND', message: 'Baggage record not found.' } }); return; } response.json({ success: true, data }); }
  catch (error) { next(error); }
});
baggageRouter.patch('/:baggageId/status', requirePermission('baggage:status:update'), async (request, response, next) => {
  const id = baggageIdSchema.safeParse(request.params.baggageId);
  const parsed = baggageStatusSchema.safeParse(request.body);
  if (!id.success || !parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid baggage status update.' } }); return; }
  try {
    const data = await changeBaggageStatus({ ...parsed.data, baggageId: id.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!data) { response.status(404).json({ success: false, error: { code: 'BAGGAGE_NOT_FOUND', message: 'Baggage record not found.' } }); return; }
    try { await publishNotification({ organizationId: request.tenant.organizationId, type: 'baggage_status_changed', severity: ['lost', 'misrouted', 'delayed'].includes(parsed.data.status) ? 'critical' : 'info', title: 'Baggage status updated', message: `A baggage record moved to ${parsed.data.status.replaceAll('_', ' ')}.`, resourceType: 'baggage', resourceId: id.data }); }
    catch (error) { logger.warn({ err: error }, 'Could not persist baggage status notification'); }
    response.json({ success: true, data });
  } catch (error) { if (error instanceof Error && error.name === 'InvalidBaggageTransitionError') { response.status(409).json({ success: false, error: { code: 'INVALID_BAGGAGE_TRANSITION', message: error.message } }); return; } next(error); }
});
baggageRouter.get('/operations/:operationId/reconciliation', requirePermission('baggage:reconcile'), async (request, response, next) => {
  const id = baggageIdSchema.safeParse(request.params.operationId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid operation ID.' } }); return; }
  try { const data = await reconcileFlightBaggage(request.tenant.organizationId, id.data); if (!data) { response.status(404).json({ success: false, error: { code: 'FLIGHT_OPERATION_NOT_FOUND', message: 'Flight operation not found.' } }); return; } response.json({ success: true, data }); }
  catch (error) { next(error); }
});
