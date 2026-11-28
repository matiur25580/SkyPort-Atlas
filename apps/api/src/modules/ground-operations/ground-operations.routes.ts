import { Router } from 'express';
import { requirePermission } from '../identity/auth.middleware.js';
import {
  createGroundTask, createTurnaround, getGroundEvents, getGroundReadiness, getTurnaround,
  listGroundTasks, listTurnarounds, updateGroundTaskStatus, updateTurnaroundStatus,
  GroundOperationsConflictError,
} from './ground-operations.service.js';
import {
  createGroundTaskSchema, createTurnaroundSchema, groundTaskIdSchema, groundTaskListQuerySchema,
  turnaroundIdSchema, turnaroundListQuerySchema, updateGroundTaskStatusSchema, updateTurnaroundStatusSchema,
} from './ground-operations.validation.js';

export const groundOperationsRouter = Router();

groundOperationsRouter.post('/', requirePermission('ground:manage'), async (request, response, next) => {
  const parsed = createTurnaroundSchema.safeParse(request.body);
  if (!parsed.success || !request.tenant || !request.auth) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid turnaround input.', details: parsed.success ? undefined : parsed.error.flatten() } }); return;
  }
  try {
    const data = await createTurnaround({ ...parsed.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    response.status(201).json({ success: true, data });
  } catch (error) {
    if (error instanceof GroundOperationsConflictError) { response.status(409).json({ success: false, error: { code: 'GROUND_OPERATIONS_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});

groundOperationsRouter.get('/', requirePermission('ground:read'), async (request, response, next) => {
  const parsed = turnaroundListQuerySchema.safeParse(request.query);
  if (!parsed.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid turnaround query.' } }); return; }
  try { response.json({ success: true, data: await listTurnarounds({ ...parsed.data, organizationId: request.tenant.organizationId }) }); }
  catch (error) { next(error); }
});

groundOperationsRouter.get('/:turnaroundId/events', requirePermission('ground:read'), async (request, response, next) => {
  const id = turnaroundIdSchema.safeParse(request.params.turnaroundId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid turnaround ID.' } }); return; }
  try {
    const data = await getGroundEvents(request.tenant.organizationId, id.data);
    if (!data) { response.status(404).json({ success: false, error: { code: 'TURNAROUND_NOT_FOUND', message: 'Turnaround was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) { next(error); }
});

groundOperationsRouter.get('/:turnaroundId/readiness', requirePermission('ground:read'), async (request, response, next) => {
  const id = turnaroundIdSchema.safeParse(request.params.turnaroundId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid turnaround ID.' } }); return; }
  try {
    const data = await getGroundReadiness(request.tenant.organizationId, id.data);
    if (!data) { response.status(404).json({ success: false, error: { code: 'TURNAROUND_NOT_FOUND', message: 'Turnaround was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) { next(error); }
});

groundOperationsRouter.get('/:turnaroundId/tasks', requirePermission('ground:read'), async (request, response, next) => {
  const id = turnaroundIdSchema.safeParse(request.params.turnaroundId);
  const parsed = groundTaskListQuerySchema.safeParse(request.query);
  if (!id.success || !parsed.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid ground task query.' } }); return; }
  try {
    const turnaround = await getTurnaround(request.tenant.organizationId, id.data);
    if (!turnaround) { response.status(404).json({ success: false, error: { code: 'TURNAROUND_NOT_FOUND', message: 'Turnaround was not found.' } }); return; }
    response.json({ success: true, data: await listGroundTasks({ ...parsed.data, turnaroundId: id.data, organizationId: request.tenant.organizationId }) });
  } catch (error) { next(error); }
});

groundOperationsRouter.post('/:turnaroundId/tasks', requirePermission('ground:manage'), async (request, response, next) => {
  const id = turnaroundIdSchema.safeParse(request.params.turnaroundId);
  const parsed = createGroundTaskSchema.safeParse(request.body);
  if (!id.success || !parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid ground task input.' } }); return; }
  try {
    const data = await createGroundTask({ ...parsed.data, turnaroundId: id.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    response.status(201).json({ success: true, data });
  } catch (error) {
    if (error instanceof GroundOperationsConflictError) { response.status(409).json({ success: false, error: { code: 'GROUND_OPERATIONS_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});

groundOperationsRouter.patch('/tasks/:taskId/status', requirePermission('ground:task:update'), async (request, response, next) => {
  const id = groundTaskIdSchema.safeParse(request.params.taskId);
  const parsed = updateGroundTaskStatusSchema.safeParse(request.body);
  if (!id.success || !parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid ground task status update.' } }); return; }
  try {
    const data = await updateGroundTaskStatus({ ...parsed.data, taskId: id.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!data) { response.status(404).json({ success: false, error: { code: 'GROUND_TASK_NOT_FOUND', message: 'Ground task was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) {
    if (error instanceof GroundOperationsConflictError) { response.status(409).json({ success: false, error: { code: 'GROUND_OPERATIONS_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});

groundOperationsRouter.patch('/:turnaroundId/status', requirePermission('ground:manage'), async (request, response, next) => {
  const id = turnaroundIdSchema.safeParse(request.params.turnaroundId);
  const parsed = updateTurnaroundStatusSchema.safeParse(request.body);
  if (!id.success || !parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid turnaround status update.' } }); return; }
  try {
    const data = await updateTurnaroundStatus({ ...parsed.data, turnaroundId: id.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    if (!data) { response.status(404).json({ success: false, error: { code: 'TURNAROUND_NOT_FOUND', message: 'Turnaround was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) {
    if (error instanceof GroundOperationsConflictError) { response.status(409).json({ success: false, error: { code: 'GROUND_OPERATIONS_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});

groundOperationsRouter.get('/:turnaroundId', requirePermission('ground:read'), async (request, response, next) => {
  const id = turnaroundIdSchema.safeParse(request.params.turnaroundId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid turnaround ID.' } }); return; }
  try {
    const data = await getTurnaround(request.tenant.organizationId, id.data);
    if (!data) { response.status(404).json({ success: false, error: { code: 'TURNAROUND_NOT_FOUND', message: 'Turnaround was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) { next(error); }
});
