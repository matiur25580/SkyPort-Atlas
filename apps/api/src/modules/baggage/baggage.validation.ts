import { z } from 'zod';
import { baggageStatuses } from './baggage.model.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
export const createBaggageSchema = z.object({
  operationId: objectId,
  bookingId: objectId.optional(),
  ticketId: objectId.optional(),
  passengerIndex: z.number().int().min(0).max(8).optional(),
  bagTag: z.string().trim().toUpperCase().min(6).max(32).regex(/^[A-Z0-9-]+$/),
  bagType: z.enum(['checked', 'cabin', 'special']),
  weight: z.number().positive().max(150),
  weightUnit: z.enum(['kg', 'lb']).default('kg'),
  originAirportId: objectId,
  destinationAirportId: objectId,
}).refine((value) => !value.ticketId || (value.bookingId && value.passengerIndex !== undefined), {
  message: 'A ticket requires a booking and passenger index.',
});
export const baggageIdSchema = objectId;
export const baggageStatusSchema = z.object({
  status: z.enum(baggageStatuses),
  exceptionCode: z.enum(['security_hold', 'weight_issue', 'routing_error', 'transfer_missed', 'unknown']).optional(),
  note: z.string().trim().max(500).optional(),
});
export const baggageListQuerySchema = z.object({
  operationId: objectId.optional(),
  status: z.enum(baggageStatuses).optional(),
  bagTag: z.string().trim().max(32).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
