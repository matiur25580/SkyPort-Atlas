import { z } from 'zod';
const objectId = z.string().length(24).regex(/^[a-f0-9]+$/i);
export const notificationIdSchema = objectId;
export const notificationListQuerySchema = z.object({
  unreadOnly: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).strict();
