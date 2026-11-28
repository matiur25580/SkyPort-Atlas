import { z } from 'zod';
export const airlineListQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  countryCode: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
  operationalStatus: z.enum(['unverified', 'active', 'inactive']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export const airlineCodeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2}$/, 'A valid two-character IATA airline code is required.');
export type AirlineListQuery = z.infer<typeof airlineListQuerySchema>;
