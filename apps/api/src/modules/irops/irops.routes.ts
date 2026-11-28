import { Router } from 'express';
import { requirePermission } from '../identity/auth.middleware.js';
import {
  addAffectedBookings, changeDisruptionStatus, createDisruption, getDisruption, getDisruptionEvents,
  IropsConflictError, listDisruptions,
} from './irops.service.js';
import {
  addAffectedBookingsSchema, createDisruptionSchema, disruptionIdSchema, disruptionListQuerySchema,
  updateDisruptionStatusSchema,
} from './irops.validation.js';

export const iropsRouter = Router();
iropsRouter.post('/', requirePermission('irops:manage'), async (request, response, next) => {
  const parsed = createDisruptionSchema.safeParse(request.body);
  if (!parsed.success || !request.tenant || !request.auth) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid disruption case.', details: parsed.success ? undefined : parsed.error.flatten() } }); return;
  }
  try {
    const data = await createDisruption({ ...parsed.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!data) { response.status(404).json({ success: false, error: { code: 'OPERATION_NOT_FOUND', message: 'Tenant flight operation was not found.' } }); return; }
    response.status(201).json({ success: true, data });
  } catch (error) {
    if (error instanceof IropsConflictError) { response.status(409).json({ success: false, error: { code: 'IROPS_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});
iropsRouter.get('/', requirePermission('irops:read'), async (request, response, next) => {
  const parsed = disruptionListQuerySchema.safeParse(request.query);
  if (!parsed.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid disruption query.' } }); return; }
  try { response.json({ success: true, data: await listDisruptions({ ...parsed.data, organizationId: request.tenant.organizationId }) }); }
  catch (error) { next(error); }
});
iropsRouter.get('/:disruptionId/events', requirePermission('irops:read'), async (request, response, next) => {
  const id = disruptionIdSchema.safeParse(request.params.disruptionId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid disruption ID.' } }); return; }
  try {
    const data = await getDisruptionEvents(request.tenant.organizationId, id.data);
    if (!data) { response.status(404).json({ success: false, error: { code: 'DISRUPTION_NOT_FOUND', message: 'Disruption case was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) { next(error); }
});
iropsRouter.patch('/:disruptionId/status', requirePermission('irops:resolve'), async (request, response, next) => {
  const id = disruptionIdSchema.safeParse(request.params.disruptionId);
  const parsed = updateDisruptionStatusSchema.safeParse(request.body);
  if (!id.success || !parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid disruption status update.' } }); return; }
  try {
    const data = await changeDisruptionStatus({ ...parsed.data, disruptionId: id.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!data) { response.status(404).json({ success: false, error: { code: 'DISRUPTION_NOT_FOUND', message: 'Disruption case was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) {
    if (error instanceof IropsConflictError) { response.status(409).json({ success: false, error: { code: 'IROPS_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});
iropsRouter.post('/:disruptionId/affected-bookings', requirePermission('irops:manage'), async (request, response, next) => {
  const id = disruptionIdSchema.safeParse(request.params.disruptionId);
  const parsed = addAffectedBookingsSchema.safeParse(request.body);
  if (!id.success || !parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid booking impact input.' } }); return; }
  try {
    const data = await addAffectedBookings({ ...parsed.data, disruptionId: id.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!data) { response.status(404).json({ success: false, error: { code: 'DISRUPTION_NOT_FOUND', message: 'Disruption case was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) {
    if (error instanceof IropsConflictError) { response.status(409).json({ success: false, error: { code: 'IROPS_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});
iropsRouter.get('/:disruptionId', requirePermission('irops:read'), async (request, response, next) => {
  const id = disruptionIdSchema.safeParse(request.params.disruptionId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid disruption ID.' } }); return; }
  try {
    const data = await getDisruption(request.tenant.organizationId, id.data);
    if (!data) { response.status(404).json({ success: false, error: { code: 'DISRUPTION_NOT_FOUND', message: 'Disruption case was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) { next(error); }
});
