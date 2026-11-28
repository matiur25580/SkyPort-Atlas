import { describe, expect, it } from 'vitest';
import { flightIdSchema, flightListQuerySchema } from './flight.validation.js';

describe('flight query validation', () => {
  it('normalizes airport and airline filters', () => {
    const parsed = flightListQuerySchema.parse({ origin: ' del ', destination: 'lhr', airline: ' ba ' });
    expect(parsed.origin).toBe('DEL');
    expect(parsed.destination).toBe('LHR');
    expect(parsed.airline).toBe('BA');
  });
  it('bounds pagination', () => {
    expect(flightListQuerySchema.parse({}).limit).toBe(25);
    expect(flightListQuerySchema.safeParse({ limit: 500 }).success).toBe(false);
    expect(flightListQuerySchema.safeParse({ page: 0 }).success).toBe(false);
  });
  it('rejects an inverted departure window', () => {
    expect(flightListQuerySchema.safeParse({
      departureFrom: '2026-12-02T12:00:00.000Z',
      departureTo: '2026-12-01T12:00:00.000Z',
    }).success).toBe(false);
  });
  it('validates Mongo document identifiers', () => {
    expect(flightIdSchema.safeParse('507f1f77bcf86cd799439011').success).toBe(true);
    expect(flightIdSchema.safeParse('not-an-id').success).toBe(false);
  });
});
