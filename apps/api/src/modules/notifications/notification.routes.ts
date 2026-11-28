import type { Request, Response } from 'express';
import { Router } from 'express';
import { requirePermission } from '../identity/auth.middleware.js';
import {
  listNotifications, markAllNotificationsRead, markNotificationRead, subscribeToOrganizationNotifications,
} from './notification.service.js';
import { notificationIdSchema, notificationListQuerySchema } from './notification.validation.js';

export const notificationRouter = Router();
notificationRouter.get('/stream', requirePermission('notifications:read'), (request: Request, response: Response) => {
  const organizationId = request.tenant?.organizationId;
  if (!organizationId) { response.status(400).json({ success: false, error: { code: 'ORGANIZATION_CONTEXT_REQUIRED', message: 'Organization context is required.' } }); return; }
  response.status(200);
  response.setHeader('Content-Type', 'text/event-stream');
  response.setHeader('Cache-Control', 'no-cache, no-transform');
  response.setHeader('Connection', 'keep-alive');
  response.setHeader('X-Accel-Buffering', 'no');
  response.flushHeaders();
  response.write(': connected\n\n');
  const unsubscribe = subscribeToOrganizationNotifications(organizationId, (payload) => {
    response.write(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`);
  });
  const heartbeat = setInterval(() => response.write(': keep-alive\n\n'), 25000);
  response.on('close', () => { clearInterval(heartbeat); unsubscribe(); });
});
notificationRouter.get('/', requirePermission('notifications:read'), async (request, response, next) => {
  const parsed = notificationListQuerySchema.safeParse(request.query);
  if (!parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid notification query.' } }); return; }
  try {
    const data = await listNotifications({ ...parsed.data, organizationId: request.tenant.organizationId, userId: request.auth.userId });
    response.json({ success: true, data });
  } catch (error) { next(error); }
});
notificationRouter.patch('/read-all', requirePermission('notifications:manage'), async (request, response, next) => {
  if (!request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'ORGANIZATION_CONTEXT_REQUIRED', message: 'Organization context is required.' } }); return; }
  try { response.json({ success: true, data: await markAllNotificationsRead(request.tenant.organizationId, request.auth.userId) }); }
  catch (error) { next(error); }
});
notificationRouter.patch('/:notificationId/read', requirePermission('notifications:manage'), async (request, response, next) => {
  const parsed = notificationIdSchema.safeParse(request.params.notificationId);
  if (!parsed.success || !request.tenant || !request.auth) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid notification ID.' } }); return; }
  try {
    const data = await markNotificationRead(request.tenant.organizationId, request.auth.userId, parsed.data);
    if (!data) { response.status(404).json({ success: false, error: { code: 'NOTIFICATION_NOT_FOUND', message: 'Notification was not found.' } }); return; }
    response.json({ success: true, data });
  } catch (error) { next(error); }
});
