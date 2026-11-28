import { z } from 'zod';
import { disruptionSeverities, disruptionStatuses, disruptionTypes } from './irops.model.js';
const objectId = z.string().regex(/^[a-f\\d]{24}$/i);
export const createDisruptionSchema = z.object({
  operationId: objectId,
  type: z.enum(disruptionTypes),
  severity: z.enum(disruptionSeverities).default('moderate'),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  reasonCode: z.string().trim().min(2).max(64).optional(),
  estimatedDelayMinutes: z.number().int().min(0).max(10080).optional(),
  divertedAirportCode: z.string().trim().toUpperCase().regex(/^[A-Z]{3,4}$/).optional(),
  affectedBookingIds: z.array(objectId).max(500).default([]),
  recoveryPlan: z.string().trim().max(3000).optional(),
}).strict().superRefine((value, ctx) => {
  if (value.type === 'delay' && value.estimatedDelayMinutes === undefined) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['estimatedDelayMinutes'], message: 'Delay cases require an estimated delay in minutes.' });
  if (value.type === 'diversion' && !value.divertedAirportCode) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['divertedAirportCode'], message: 'Diversion cases require a destination airport code.' });
});
export const disruptionListQuerySchema = z.object({
  status: z.enum(disruptionStatuses).optional(),
  severity: z.enum(disruptionSeverities).optional(),
  type: z.enum(disruptionTypes).optional(),
  operationId: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export const disruptionIdSchema = objectId;
export const updateDisruptionStatusSchema = z.object({
  status: z.enum(disruptionStatuses),
  note: z.string().trim().max(1000).optional(),
  resolutionNote: z.string().trim().min(3).max(2000).optional(),
}).strict().superRefine((value, ctx) => {
  if (['resolved', 'closed'].includes(value.status) && !value.resolutionNote) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['resolutionNote'], message: 'A resolution note is required.' });
});
export const addAffectedBookingsSchema = z.object({
  bookingIds: z.array(objectId).min(1).max(500),
  note: z.string().trim().max(1000).optional(),
}).strict();
