import { describe, expect, it } from 'vitest';
import { createBaggageSchema, baggageStatusSchema } from './baggage.validation.js';

const validBag = {
  operationId: '507f1f77bcf86cd799439011',
  bagTag: 'AB12345678',
  bagType: 'checked',
  weight: 18.5,
  originAirportId: '507f1f77bcf86cd799439012',
  destinationAirportId: '507f1f77bcf86cd799439013',
};

describe('baggage validation', () => {
  it('normalizes bag tags and defaults the weight unit', () => {
    expect(createBaggageSchema.parse({ ...validBag, bagTag: ' ab12345678 ' })).toMatchObject({
      bagTag: 'AB12345678', weightUnit: 'kg',
    });
  });

  it('requires a booking and passenger index when a ticket is supplied', () => {
    expect(createBaggageSchema.safeParse({ ...validBag, ticketId: '507f1f77bcf86cd799439014' }).success).toBe(false);
  });

  it('rejects malformed tags and out-of-range weights', () => {
    expect(createBaggageSchema.safeParse({ ...validBag, bagTag: 'x' }).success).toBe(false);
    expect(createBaggageSchema.safeParse({ ...validBag, weight: 151 }).success).toBe(false);
  });

  it('validates lifecycle status updates', () => {
    expect(baggageStatusSchema.safeParse({ status: 'loaded' }).success).toBe(true);
    expect(baggageStatusSchema.safeParse({ status: 'teleported' }).success).toBe(false);
  });
});
