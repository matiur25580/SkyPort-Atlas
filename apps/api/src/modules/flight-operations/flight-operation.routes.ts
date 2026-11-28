import { logger } from '../../config/logger.js';
import { publishNotification } from '../notifications/notification.service.js';
import { Router } from 'express';
import { requirePermission } from '../identity/auth.middleware.js';
import { changeFlightOperationStatus, createFlightOperation, getFlightOperationEvents, listFlightOperations } from './flight-operation.service.js';
import { createOperationSchema, operationIdSchema, operationListQuerySchema, updateOperationStatusSchema } from './flight-operation.validation.js';

export const flightOperationRouter = Router();

flightOperationRouter.get('/', requirePermission('flights:read'), async (request, response, next) => {
  const parsed = operationListQuerySchema.safeParse(request.query);
  if (!parsed.success || !request.tenant) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid operation query.' } }); return;
  }
  try { response.json({ success: true, data: await listFlightOperations(request.tenant.organizationId, parsed.data) }); }
  catch (error) { next(error); }
});

flightOperationRouter.post('/', requirePermission('flights:write'), async (request, response, next) => {
  const parsed = createOperationSchema.safeParse(request.body);
  if (!parsed.success || !request.tenant || !request.auth) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid flight operation.' } }); return;
  }
  try {
    const operation = await createFlightOperation({ ...parsed.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!operation) { response.status(404).json({ success: false, error: { code: 'FLIGHT_NOT_FOUND', message: 'Reference flight was not found.' } }); return; }
    response.status(201).json({ success: true, data: operation });
  } catch (error) { next(error); }
});

flightOperationRouter.patch('/:operationId/status', requirePermission('flights:status:update'), async (request, response, next) => {
  const id = operationIdSchema.safeParse(request.params.operationId);
  const body = updateOperationStatusSchema.safeParse(request.body);
  if (!id.success || !body.success || !request.tenant || !request.auth) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid status update.' } }); return;
  }
  try {
    const operation = await changeFlightOperationStatus({
      organizationId: request.tenant.organizationId, userId: request.auth.userId,
      operationId: id.data, ...body.data,
    });
    if (!operation) { response.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Flight operation was not found.' } }); return; }
    try { await publishNotification({ organizationId: request.tenant.organizationId, type: 'flight_status_changed', severity: body.data.status === 'cancelled' ? 'critical' : body.data.status === 'delayed' ? 'warning' : 'info', title: 'Flight operation status changed', message: `A tenant flight operation changed to ${body.data.status.replaceAll('_', ' ')}.`, resourceType: 'flight_operation', resourceId: id.data }); }
    catch (error) { logger.warn({ err: error }, 'Could not persist flight status notification'); }
    response.json({ success: true, data: operation });
  } catch (error) {
    if (error instanceof Error && error.name === 'InvalidStatusTransitionError') {
      response.status(409).json({ success: false, error: { code: 'INVALID_STATUS_TRANSITION', message: error.message } }); return;
    }
    next(error);
  }
});

flightOperationRouter.get('/:operationId/events', requirePermission('flights:read'), async (request, response, next) => {
  const id = operationIdSchema.safeParse(request.params.operationId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid operation ID.' } }); return; }
  try { response.json({ success: true, data: await getFlightOperationEvents(request.tenant.organizationId, id.data) }); }
  catch (error) { next(error); }
});
