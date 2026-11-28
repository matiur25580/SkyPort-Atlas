import { z } from 'zod';
import { operationStatuses } from './flight-operation.model.js';

export const createOperationSchema = z.object({
  flightId: z.string().regex(/^[a-f\d]{24}$/i),
  terminal: z.string().trim().max(40).optional(),
  gate: z.string().trim().max(24).optional(),
  operationalNote: z.string().trim().max(1000).optional(),
});
export const updateOperationStatusSchema = z.object({
  status: z.enum(operationStatuses),
  note: z.string().trim().max(1000).optional(),
});
export const operationListQuerySchema = z.object({
  status: z.enum(operationStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export const operationIdSchema = z.string().regex(/^[a-f\d]{24}$/i);
