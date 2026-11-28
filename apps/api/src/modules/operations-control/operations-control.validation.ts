import { z } from 'zod';
export const operationsOverviewQuerySchema = z.object({
  windowHours: z.coerce.number().int().min(1).max(72).default(24),
});
