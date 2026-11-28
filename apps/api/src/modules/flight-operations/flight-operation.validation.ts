import { z } from 'zod';
import { flightStatuses } from '../flights/flight.model.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'A valid ID is required.');
const status = z.enum(flightStatuses);
export const operationIdSchema = objectId;
export const createFlightOperationSchema = z.object({ flightId: objectId });
export const operationListQuerySchema = z.object({
  status: status.optional(),
  search: z.string().trim().toUpperCase().min(1).max(12).regex(/^[A-Z0-9]+$/).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export const updateOperationStatusSchema = z.object({
  nextStatus: status,
  reason: z.string().trim().min(3).max(500).optional(),
  occurredAt: z.coerce.date().optional(),
}).superRefine((value, context) => {
  if ((value.nextStatus === 'delayed' || value.nextStatus === 'cancelled') && !value.reason) {
    context.addIssue({ code: 'custom', path: ['reason'], message: 'A reason is required for delayed or cancelled flights.' });
  }
  if (value.occurredAt && value.occurredAt.getTime() > Date.now() + 60_000) {
    context.addIssue({ code: 'custom', path: ['occurredAt'], message: 'An operational event cannot be recorded in the future.' });
  }
});
export const updateOperationDetailsSchema = z.object({
  terminal: z.string().trim().min(1).max(40).optional(),
  gate: z.string().trim().toUpperCase().min(1).max(12).regex(/^[A-Z0-9-]+$/).optional(),
  estimatedDepartureAt: z.coerce.date().optional(),
  estimatedArrivalAt: z.coerce.date().optional(),
  operationalNote: z.string().trim().max(1000).optional(),
}).strict().superRefine((value, context) => {\n  if (value.estimatedDepartureAt && value.estimatedArrivalAt && value.estimatedArrivalAt <= value.estimatedDepartureAt) {\n    context.addIssue({ code: 'custom', path: ['estimatedArrivalAt'], message: 'Estimated arrival must be after estimated departure.' });\n  }\n}).refine(value => Object.keys(value).length > 0, 'At least one operational detail is required.');
export type OperationListQuery = z.infer<typeof operationListQuerySchema>;
