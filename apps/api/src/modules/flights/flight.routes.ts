import { Router } from 'express';
import { getFlightById, getFlightStatusHistory, listFlights } from './flight.service.js';
import { flightIdSchema, flightListQuerySchema } from './flight.validation.js';

export const flightRouter = Router();

flightRouter.get('/', async (request, response, next) => {
  const parsed = flightListQuerySchema.safeParse(request.query);
  if (!parsed.success) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid flight query parameters.', details: parsed.error.flatten() } });
    return;
  }
  try {
    response.json({ success: true, data: await listFlights(parsed.data) });
  } catch (error) {
    next(error);
  }
});

flightRouter.get('/:flightId/status-history', async (request, response, next) => {
  const parsed = flightIdSchema.safeParse(request.params.flightId);
  if (!parsed.success) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid flight ID is required.' } });
    return;
  }
  try {
    const flight = await getFlightById(parsed.data);
    if (!flight) {
      response.status(404).json({ success: false, error: { code: 'FLIGHT_NOT_FOUND', message: 'Flight was not found.' } });
      return;
    }
    response.json({ success: true, data: await getFlightStatusHistory(parsed.data) });
  } catch (error) {
    next(error);
  }
});

flightRouter.get('/:flightId', async (request, response, next) => {
  const parsed = flightIdSchema.safeParse(request.params.flightId);
  if (!parsed.success) {
    response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid flight ID is required.' } });
    return;
  }
  try {
    const flight = await getFlightById(parsed.data);
    if (!flight) {
      response.status(404).json({ success: false, error: { code: 'FLIGHT_NOT_FOUND', message: 'Flight was not found.' } });
      return;
    }
    response.json({ success: true, data: flight });
  } catch (error) {
    next(error);
  }
});
