import { Router } from 'express';
import { airportCodeSchema, airportListQuerySchema } from './airport.validation.js';
import { getAirportByIataCode, listAirports } from './airport.service.js';
export const airportRouter = Router();
airportRouter.get('/', async (request, response, next) => {
  const parsed = airportListQuerySchema.safeParse(request.query);
  if (!parsed.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid airport query parameters.', details: parsed.error.flatten() } }); return; }
  try { response.json({ success: true, data: await listAirports(parsed.data) }); } catch (error) { next(error); }
});
airportRouter.get('/:iataCode', async (request, response, next) => {
  const parsedCode = airportCodeSchema.safeParse(request.params.iataCode);
  if (!parsedCode.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid IATA code is required.' } }); return; }
  try {
    const airport = await getAirportByIataCode(parsedCode.data);
    if (!airport) { response.status(404).json({ success: false, error: { code: 'AIRPORT_NOT_FOUND', message: 'Airport was not found.' } }); return; }
    response.json({ success: true, data: airport });
  } catch (error) { next(error); }
});
