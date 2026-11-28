import { z } from 'zod';
import { flightStatuses } from './flight.model.js';

const airportCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3}$/);
const airlineCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2}$/);
const flightStatus = z.enum(flightStatuses);

export const flightListQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  origin: airportCode.optional(),
  destination: airportCode.optional(),
  airline: airlineCode.optional(),
  status: flightStatus.optional(),
  departureFrom: z.coerce.date().optional(),
  departureTo: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).superRefine((value, context) => {
  if (value.departureFrom && value.departureTo && value.departureTo <= value.departureFrom) {
    context.addIssue({ code: 'custom', path: ['departureTo'], message: 'departureTo must be later than departureFrom.' });
  }
});

export const flightIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'A valid flight ID is required.');
export type FlightListQuery = z.infer<typeof flightListQuerySchema>;
