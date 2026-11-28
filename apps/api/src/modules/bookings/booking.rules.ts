export type BookingStatus='held'|'confirmed'|'cancelled'|'expired';
export const canConfirmBooking=(status:BookingStatus,expiresAt:Date,now=new Date())=>status==='held'&&expiresAt.getTime()>now.getTime();
export const canCancelBooking=(status:BookingStatus)=>status==='held'||status==='confirmed';
