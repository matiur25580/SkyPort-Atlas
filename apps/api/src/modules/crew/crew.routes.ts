import { logger } from '../../config/logger.js';
import { publishNotification } from '../notifications/notification.service.js';
import { Router } from 'express';
import { requirePermission } from '../identity/auth.middleware.js';
import { CrewConflictError, createCrewAssignment, createCrewMember, getCrewEvents, listCrewAssignments, listCrewMembers, updateCrewAssignmentStatus } from './crew.service.js';
import { assignmentIdSchema, assignmentStatusSchema, createAssignmentSchema, createCrewMemberSchema, crewIdSchema, crewListQuerySchema } from './crew.validation.js';

export const crewRouter = Router();

crewRouter.get('/', requirePermission('crew:read'), async (request, response, next) => {
  const parsed = crewListQuerySchema.safeParse(request.query);
  if (!parsed.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid crew query.' } }); return; }
  try { response.json({ success: true, data: await listCrewMembers(request.tenant.organizationId, parsed.data) }); }
  catch (error) { next(error); }
});

crewRouter.post('/', requirePermission('crew:create'), async (request, response, next) => {
  const parsed = createCrewMemberSchema.safeParse(request.body);
  if (!parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid crew member.' } }); return; }
  try {
    const member = await createCrewMember({ ...parsed.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    response.status(201).json({ success: true, data: member });
  } catch (error) { next(error); }
});

crewRouter.get('/:crewMemberId/events', requirePermission('crew:read'), async (request, response, next) => {
  const id = crewIdSchema.safeParse(request.params.crewMemberId);
  if (!id.success || !request.tenant) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid crew member ID.' } }); return; }
  try { response.json({ success: true, data: await getCrewEvents(request.tenant.organizationId, id.data) }); }
  catch (error) { next(error); }
});

crewRouter.get('/assignments', requirePermission('crew:read'), async (request, response, next) => {
  const operationId = request.query.operationId;
  if (operationId !== undefined && (typeof operationId !== 'string' || !/^[a-f0-9]{24}$/i.test(operationId))) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid operation ID.' } }); return;
  }
  if (!request.tenant) { response.status(400).json({ success: false, error: { code: 'TENANT_CONTEXT_REQUIRED', message: 'Tenant context is required.' } }); return; }
  try { response.json({ success: true, data: await listCrewAssignments(request.tenant.organizationId, operationId as string | undefined) }); }
  catch (error) { next(error); }
});

crewRouter.post('/assignments', requirePermission('crew:assign'), async (request, response, next) => {
  const parsed = createAssignmentSchema.safeParse(request.body);
  if (!parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid crew assignment.' } }); return; }
  try {
    const assignment = await createCrewAssignment({ ...parsed.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    try { await publishNotification({ organizationId: request.tenant.organizationId, type: 'crew_assignment_created', severity: 'info', title: 'Crew assignment created', message: 'A crew duty assignment was added to a tenant flight operation.', resourceType: 'crew_assignment', resourceId: String((assignment as { _id: unknown })._id) }); }
    catch (error) { logger.warn({ err: error }, 'Could not persist crew assignment notification'); }
    response.status(201).json({ success: true, data: assignment });
  } catch (error) {
    if (error instanceof CrewConflictError) { response.status(409).json({ success: false, error: { code: 'CREW_ASSIGNMENT_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});

crewRouter.patch('/assignments/:assignmentId/status', requirePermission('crew:assign'), async (request, response, next) => {
  const id = assignmentIdSchema.safeParse(request.params.assignmentId);
  const body = assignmentStatusSchema.safeParse(request.body);
  if (!id.success || !body.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid assignment status update.' } }); return; }
  try {
    const assignment = await updateCrewAssignmentStatus({
      organizationId: request.tenant.organizationId, userId: request.auth.userId,
      assignmentId: id.data, status: body.data.status,
    });
    if (!assignment) { response.status(404).json({ success: false, error: { code: 'CREW_ASSIGNMENT_NOT_FOUND', message: 'Crew assignment was not found.' } }); return; }
    try { await publishNotification({ organizationId: request.tenant.organizationId, type: 'crew_assignment_status_changed', severity: body.data.status === 'cancelled' ? 'warning' : 'info', title: 'Crew assignment updated', message: `A crew duty assignment was ${body.data.status}.`, resourceType: 'crew_assignment', resourceId: id.data }); }
    catch (error) { logger.warn({ err: error }, 'Could not persist crew assignment status notification'); }
    response.json({ success: true, data: assignment });
  } catch (error) {
    if (error instanceof CrewConflictError) { response.status(409).json({ success: false, error: { code: 'CREW_ASSIGNMENT_CONFLICT', message: error.message } }); return; }
    next(error);
  }
});
