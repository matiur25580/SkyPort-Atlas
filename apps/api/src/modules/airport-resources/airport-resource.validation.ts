import {z} from 'zod';
import {airportResourceStatuses,airportResourceTypes} from './airport-resource.model.js';
const objectId=z.string().regex(/^[a-f0-9]{24}$/i);const date=z.coerce.date();
export const createAirportResourceSchema=z.object({airportId:objectId,code:z.string().trim().min(1).max(24).regex(/^[A-Za-z0-9-]+$/),type:z.enum(airportResourceTypes),terminal:z.string().trim().max(40).optional(),notes:z.string().trim().max(500).optional()}).strict();
export const resourceListQuerySchema=z.object({airportId:objectId.optional(),type:z.enum(airportResourceTypes).optional(),status:z.enum(airportResourceStatuses).optional(),search:z.string().trim().max(60).optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(20)});
export const resourceIdSchema=objectId;
export const resourceStatusSchema=z.object({status:z.enum(['available','closed','maintenance']),note:z.string().trim().max(500).optional()}).strict();
export const createAllocationSchema=z.object({resourceId:objectId,operationId:objectId,startAt:date,endAt:date,note:z.string().trim().max(500).optional()}).strict()
.refine(v=>v.endAt>v.startAt,{message:'Allocation end must be after allocation start.',path:['endAt']})
.refine(v=>v.endAt.getTime()-v.startAt.getTime()<=24*60*60*1000,{message:'A resource allocation cannot exceed 24 hours.',path:['endAt']});
export const allocationListQuerySchema=z.object({resourceId:objectId.optional(),operationId:objectId.optional(),status:z.enum(['planned','confirmed','active','released','cancelled']).optional(),from:date.optional(),to:date.optional(),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(20)}).refine(v=>!v.from||!v.to||v.to>v.from,{message:'The to date must be after the from date.',path:['to']});
export const allocationIdSchema=objectId;
export const allocationStatusSchema=z.object({status:z.enum(['confirmed','active','released','cancelled']),note:z.string().trim().max(500).optional()}).strict();
