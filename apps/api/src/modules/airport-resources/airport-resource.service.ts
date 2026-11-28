import mongoose from 'mongoose';
import {Airport} from '../airports/airport.model.js';
import {Flight} from '../flights/flight.model.js';
import {FlightOperation} from '../flight-operations/flight-operation.model.js';
import {AirportResource,AirportResourceEvent,GateAllocation} from './airport-resource.model.js';
import {activeAllocationStatuses,hasAllocationConflict,isAllowedAllocationTransition} from './airport-resource.rules.js';
export class AirportResourceConflictError extends Error{constructor(message:string){super(message);this.name='AirportResourceConflictError';}}
export async function createAirportResource(input:{organizationId:string;userId:string;airportId:string;code:string;type:string;terminal?:string;notes?:string}){
 const session=await mongoose.startSession();try{let created:unknown=null;await session.withTransaction(async()=>{
 const airport=await Airport.findById(input.airportId).select('_id').session(session);if(!airport)throw new AirportResourceConflictError('A valid airport reference is required.');
 const [resource]=await AirportResource.create([{organizationId:input.organizationId,airportId:input.airportId,code:input.code,type:input.type,terminal:input.terminal,notes:input.notes,createdBy:input.userId,updatedBy:input.userId}],{session});
 if(!resource)throw new Error('Airport resource creation did not return a document.');
 await AirportResourceEvent.create([{organizationId:input.organizationId,resourceId:resource._id,actorUserId:input.userId,eventType:'resource_created',nextStatus:'available',details:{airportId:input.airportId,code:resource.code,type:resource.type}}],{session});created=resource.toObject();});return created;}finally{await session.endSession();}}
export async function listAirportResources(input:{organizationId:string;airportId?:string;type?:string;status?:string;search?:string;page:number;limit:number}){
 const filter:Record<string,unknown>={organizationId:input.organizationId};if(input.airportId)filter.airportId=input.airportId;if(input.type)filter.type=input.type;if(input.status)filter.status=input.status;
 if(input.search){const escaped=input.search.replace(/[.*+?^$()|[\]\\]/g,'\\$&');filter.code={$regex:escaped,$options:'i'};}
 const skip=(input.page-1)*input.limit;const [items,total]=await Promise.all([AirportResource.find(filter).sort({airportId:1,type:1,code:1}).skip(skip).limit(input.limit).populate({path:'airportId',select:'name iataCode icaoCode'}).lean(),AirportResource.countDocuments(filter)]);
 return{items,pagination:{page:input.page,limit:input.limit,total,totalPages:Math.ceil(total/input.limit)}};}
export async function updateAirportResourceStatus(input:{organizationId:string;userId:string;resourceId:string;status:string;note?:string}){
 const session=await mongoose.startSession();try{let updated:unknown=null;await session.withTransaction(async()=>{
 const resource=await AirportResource.findOne({_id:input.resourceId,organizationId:input.organizationId}).session(session);if(!resource)return;
 if(resource.status===input.status)throw new AirportResourceConflictError('Resource already has this status.');
 if(input.status!=='available'){const occupied=await GateAllocation.exists({organizationId:input.organizationId,resourceId:resource._id,status:{$in:activeAllocationStatuses},endAt:{$gt:new Date()}}).session(session);if(occupied)throw new AirportResourceConflictError('A resource with a current or future active allocation cannot be closed or placed in maintenance.');}
 const previousStatus=resource.status;resource.status=input.status as typeof resource.status;resource.updatedBy=new mongoose.Types.ObjectId(input.userId);await resource.save({session});
 await AirportResourceEvent.create([{organizationId:input.organizationId,resourceId:resource._id,actorUserId:input.userId,eventType:'resource_status_changed',previousStatus,nextStatus:input.status,note:input.note}],{session});updated=resource.toObject();});return updated;}finally{await session.endSession();}}
export async function createGateAllocation(input:{organizationId:string;userId:string;resourceId:string;operationId:string;startAt:Date;endAt:Date;note?:string}){
 const session=await mongoose.startSession();try{let created:unknown=null;await session.withTransaction(async()=>{
 const resource=await AirportResource.findOne({_id:input.resourceId,organizationId:input.organizationId,status:'available'}).session(session);if(!resource)throw new AirportResourceConflictError('An available resource in this organization is required.');
 const operation=await FlightOperation.findOne({_id:input.operationId,organizationId:input.organizationId,status:{$in:['scheduled','boarding','delayed']}}).session(session);if(!operation)throw new AirportResourceConflictError('An active pre-departure flight operation in this organization is required.');
 const flight=await Flight.findById(operation.flightId).select('originAirportId').session(session);if(!flight||!flight.originAirportId.equals(resource.airportId))throw new AirportResourceConflictError('The resource airport must match the flight origin airport.');
 // Updating the resource creates a transaction write-conflict point for concurrent reservations of this resource.
 const lock=await AirportResource.updateOne({_id:resource._id,organizationId:input.organizationId,status:'available'},{$inc:{allocationVersion:1}},{session});if(lock.modifiedCount!==1)throw new AirportResourceConflictError('Resource availability changed; retry the allocation.');
 const conflicts=await GateAllocation.find({organizationId:input.organizationId,resourceId:resource._id,status:{$in:activeAllocationStatuses},startAt:{$lt:input.endAt},endAt:{$gt:input.startAt}}).session(session).select('startAt endAt').lean();
 if(hasAllocationConflict(conflicts,input.startAt,input.endAt))throw new AirportResourceConflictError('This resource already has an overlapping allocation.');
 const [allocation]=await GateAllocation.create([{organizationId:input.organizationId,resourceId:resource._id,operationId:operation._id,flightId:operation.flightId,startAt:input.startAt,endAt:input.endAt,status:'planned',note:input.note,createdBy:input.userId,updatedBy:input.userId}],{session});
 if(!allocation)throw new Error('Gate allocation creation did not return a document.');
 await AirportResourceEvent.create([{organizationId:input.organizationId,resourceId:resource._id,allocationId:allocation._id,operationId:operation._id,actorUserId:input.userId,eventType:'allocation_created',nextStatus:'planned',details:{startAt:input.startAt,endAt:input.endAt}}],{session});created=allocation.toObject();});return created;}finally{await session.endSession();}}
export async function listGateAllocations(input:{organizationId:string;resourceId?:string;operationId?:string;status?:string;from?:Date;to?:Date;page:number;limit:number}){
 const filter:Record<string,unknown>={organizationId:input.organizationId};if(input.resourceId)filter.resourceId=input.resourceId;if(input.operationId)filter.operationId=input.operationId;if(input.status)filter.status=input.status;
 if(input.from||input.to){if(input.to)filter.startAt={$lt:input.to};if(input.from)filter.endAt={$gt:input.from};}
 const skip=(input.page-1)*input.limit;const [items,total]=await Promise.all([GateAllocation.find(filter).sort({startAt:1}).skip(skip).limit(input.limit).populate({path:'resourceId',select:'code type terminal airportId'}).populate({path:'operationId',select:'status terminal gate'}).populate({path:'flightId',select:'flightNumber'}).lean(),GateAllocation.countDocuments(filter)]);
 return{items,pagination:{page:input.page,limit:input.limit,total,totalPages:Math.ceil(total/input.limit)}};}
export async function updateGateAllocationStatus(input:{organizationId:string;userId:string;allocationId:string;status:string;note?:string}){
 const session=await mongoose.startSession();try{let updated:unknown=null;await session.withTransaction(async()=>{
 const allocation=await GateAllocation.findOne({_id:input.allocationId,organizationId:input.organizationId}).session(session);if(!allocation)return;
 if(!isAllowedAllocationTransition(allocation.status,input.status))throw new AirportResourceConflictError(`Allocation transition from ${allocation.status} to ${input.status} is not allowed.`);
 const previousStatus=allocation.status;allocation.status=input.status as typeof allocation.status;allocation.updatedBy=new mongoose.Types.ObjectId(input.userId);await allocation.save({session});
 await AirportResourceEvent.create([{organizationId:input.organizationId,resourceId:allocation.resourceId,allocationId:allocation._id,operationId:allocation.operationId,actorUserId:input.userId,eventType:'allocation_status_changed',previousStatus,nextStatus:input.status,note:input.note}],{session});updated=allocation.toObject();});return updated;}finally{await session.endSession();}}
export async function getAirportResourceEvents(organizationId:string,resourceId:string){return AirportResourceEvent.find({organizationId,resourceId}).sort({occurredAt:1}).lean();}
