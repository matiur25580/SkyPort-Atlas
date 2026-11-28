import {z} from 'zod';
export const bookingIdSchema=z.string().regex(/^[a-f\\d]{24}$/i);
export const inventoryInputSchema=z.object({flightId:bookingIdSchema,capacity:z.coerce.number().int().min(1).max(1000)});
export const bookingInputSchema=z.object({flightId:bookingIdSchema,passengers:z.array(z.object({fullName:z.string().trim().min(2).max(120),email:z.string().trim().email().max(254)})).min(1).max(9)});
export const bookingQuerySchema=z.object({status:z.enum(['held','confirmed','cancelled','expired']).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(25)});
