import { z } from 'zod';
export const airportListQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  countryCode: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
  continent: z.enum(['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA']).optional(),
  airportType: z.enum(['large_airport', 'medium_airport']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export const airportCodeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3}$/, 'A valid three-character IATA code is required.');
export type AirportListQuery = z.infer<typeof airportListQuerySchema>;
