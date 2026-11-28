import { Router } from 'express';
import { requirePermission } from '../identity/auth.middleware.js';
import { getOperationsOverview } from './operations-control.service.js';
import { operationsOverviewQuerySchema } from './operations-control.validation.js';

export const operationsControlRouter = Router();
operationsControlRouter.get('/overview', requirePermission('operations:read'), async (request, response, next) => {
  const parsed = operationsOverviewQuerySchema.safeParse(request.query);
  if (!parsed.success || !request.tenant) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid operations overview query.' } });
    return;
  }
  try {
    const data = await getOperationsOverview(request.tenant.organizationId, parsed.data.windowHours);
    response.json({ success: true, data });
  } catch (error) { next(error); }
});
