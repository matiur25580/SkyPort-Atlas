import { Router } from 'express';
import { airlineCodeSchema, airlineListQuerySchema } from './airline.validation.js';
import { getAirlineByIataCode, listAirlines } from './airline.service.js';
export const airlineRouter = Router();
airlineRouter.get('/', async (request, response, next) => {
  const parsed = airlineListQuerySchema.safeParse(request.query);
  if (!parsed.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid airline query parameters.', details: parsed.error.flatten() } }); return; }
  try { response.json({ success: true, data: await listAirlines(parsed.data) }); } catch (error) { next(error); }
});
airlineRouter.get('/:iataCode', async (request, response, next) => {
  const parsedCode = airlineCodeSchema.safeParse(request.params.iataCode);
  if (!parsedCode.success) { response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid IATA airline code is required.' } }); return; }
  try {
    const airline = await getAirlineByIataCode(parsedCode.data);
    if (!airline) { response.status(404).json({ success: false, error: { code: 'AIRLINE_NOT_FOUND', message: 'Airline was not found.' } }); return; }
    response.json({ success: true, data: airline });
  } catch (error) { next(error); }
});
