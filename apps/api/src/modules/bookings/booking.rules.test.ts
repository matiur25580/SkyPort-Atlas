import {describe,it,expect} from 'vitest';
import {canCancelBooking,canConfirmBooking} from './booking.rules.js';
describe('booking lifecycle',()=>{const future=new Date(Date.now()+60000),past=new Date(Date.now()-60000);
it('confirms only an unexpired hold',()=>{expect(canConfirmBooking('held',future)).toBe(true);expect(canConfirmBooking('held',past)).toBe(false);expect(canConfirmBooking('confirmed',future)).toBe(false);});
it('cancels only held or confirmed bookings',()=>{expect(canCancelBooking('held')).toBe(true);expect(canCancelBooking('confirmed')).toBe(true);expect(canCancelBooking('cancelled')).toBe(false);expect(canCancelBooking('expired')).toBe(false);});});
