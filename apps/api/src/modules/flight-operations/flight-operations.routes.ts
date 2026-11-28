import { Router } from 'express';
import { authenticate, requirePermission, requireTenantContext } from '../identity/auth.middleware.js';
import {
  createFlightOperation, getFlightOperation, listFlightOperationEvents, listFlightOperations,
  transitionFlightOperation, updateFlightOperationDetails,
} from './flight-operation.service.js';
import {
  createFlightOperationSchema, operationIdSchema, operationListQuerySchema,
  updateOperationDetailsSchema, updateOperationStatusSchema,
} from './flight-operation.validation.js';

export const flightOperationsRouter = Router();
flightOperationsRouter.use(authenticate, requireTenantContext);
function invalid(response: import('express').Response, details: unknown) {
  response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'The request is invalid.', details } });
}
function meta(request: import('express').Request) {
  return { ip: request.ip, userAgent: request.header('user-agent') };
}

flightOperationsRouter.get('/', requirePermission('flights:read'), async (request, response, next) => {
  const parsed = operationListQuerySchema.safeParse(request.query);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try {
    response.json({ success: true, data: await listFlightOperations(request.tenant!.organizationId, parsed.data) });
  } catch (error) { next(error); }
});

flightOperationsRouter.post('/', requirePermission('flights:write'), async (request, response, next) => {
  const parsed = createFlightOperationSchema.safeParse(request.body);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try {
    const result = await createFlightOperation(request.tenant!.organizationId, request.auth!.userId, parsed.data.flightId, meta(request));
    if (result.kind === 'not-found') { response.status(404).json({ success: false, error: { code: 'FLIGHT_NOT_FOUND', message: 'The shared flight schedule record was not found.' } }); return; }
    if (result.kind === 'duplicate') { response.status(409).json({ success: false, error: { code: 'OPERATION_ALREADY_EXISTS', message: 'This flight already has an operations record in this organization.' } }); return; }
    response.status(201).json({ success: true, data: result.operation });
  } catch (error) { next(error); }
});

flightOperationsRouter.get('/:operationId/events', requirePermission('flights:read'), async (request, response, next) => {
  const parsed = operationIdSchema.safeParse(request.params.operationId);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try {
    const events = await listFlightOperationEvents(request.tenant!.organizationId, parsed.data);
    if (!events) { response.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Flight operation was not found.' } }); return; }
    response.json({ success: true, data: events });
  } catch (error) { next(error); }
});

flightOperationsRouter.get('/:operationId', requirePermission('flights:read'), async (request, response, next) => {
  const parsed = operationIdSchema.safeParse(request.params.operationId);
  if (!parsed.success) { invalid(response, parsed.error.flatten()); return; }
  try {
    const operation = await getFlightOperation(request.tenant!.organizationId, parsed.data);
    if (!operation) { response.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Flight operation was not found.' } }); return; }
    response.json({ success: true, data: operation });
  } catch (error) { next(error); }
});

flightOperationsRouter.patch('/:operationId/status', requirePermission('flights:status:update'), async (request, response, next) => {
  const id = operationIdSchema.safeParse(request.params.operationId);
  const body = updateOperationStatusSchema.safeParse(request.body);
  if (!id.success || !body.success) { invalid(response, { params: id.success ? undefined : id.error.flatten(), body: body.success ? undefined : body.error.flatten() }); return; }
  try {
    const result = await transitionFlightOperation(request.tenant!.organizationId, request.auth!.userId, id.data, body.data.nextStatus, body.data.reason, body.data.occurredAt, meta(request));
    if (result.kind === 'not-found') { response.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Flight operation was not found.' } }); return; }
    if (result.kind === 'invalid-transition') { response.status(409).json({ success: false, error: { code: 'INVALID_STATUS_TRANSITION', message: `Cannot transition from ${result.previousStatus} to ${body.data.nextStatus}.` } }); return; }
    if (result.kind === 'conflict') { response.status(409).json({ success: false, error: { code: 'OPERATION_CONFLICT', message: 'The operation changed concurrently. Reload and retry.' } }); return; }
    response.json({ success: true, data: result.operation });
  } catch (error) { next(error); }
});

flightOperationsRouter.patch('/:operationId/details', requirePermission('flights:write'), async (request, response, next) => {
  const id = operationIdSchema.safeParse(request.params.operationId);
  const body = updateOperationDetailsSchema.safeParse(request.body);
  if (!id.success || !body.success) { invalid(response, { params: id.success ? undefined : id.error.flatten(), body: body.success ? undefined : body.error.flatten() }); return; }
  try {
    const result = await updateFlightOperationDetails(request.tenant!.organizationId, request.auth!.userId, id.data, body.data, meta(request));
    if (result.kind === 'not-found') { response.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Flight operation was not found.' } }); return; }
    if (result.kind === 'conflict') { response.status(409).json({ success: false, error: { code: 'OPERATION_CONFLICT', message: 'The operation changed concurrently. Reload and retry.' } }); return; }
    if (result.kind === 'invalid-details') { response.status(400).json({ success: false, error: { code: 'INVALID_OPERATION_TIMES', message: 'Estimated arrival must be after estimated departure.' } }); return; }
    response.json({ success: true, data: result.operation });
  } catch (error) { next(error); }
});
