import {z} from 'zod';
export const objectIdSchema=z.string().regex(/^[a-f0-9]{24}$/i);
const passenger=z.object({fullName:z.string().trim().min(2).max(120),email:z.string().trim().email().max(254)});
export const createInventorySchema=z.object({flightId:objectIdSchema,capacity:z.coerce.number().int().min(1).max(1000)});
export const createBookingSchema=z.object({flightId:objectIdSchema,passengers:z.array(passenger).min(1).max(9)});
export const bookingListQuerySchema=z.object({status:z.enum(['held','confirmed','cancelled','expired']).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(25)});