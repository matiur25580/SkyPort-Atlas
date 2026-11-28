import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { Booking, Ticket } from '../bookings/booking.model.js';
import { Flight } from '../flights/flight.model.js';
import { FlightOperation } from '../flight-operations/flight-operation.model.js';
import { BoardingPass, CheckInEvent } from './check-in.model.js';
function domainError(name:string,message:string){const error=new Error(message);error.name=name;return error;}
export async function checkInBooking(input:{organizationId:string;bookingId:string;actorUserId:string;ownerUserId?:string}){
 const session=await mongoose.startSession();
 try{let result:unknown=null;await session.withTransaction(async()=>{
  const q:Record<string,unknown>={_id:input.bookingId,organizationId:input.organizationId,status:'confirmed'};
  if(input.ownerUserId)q.bookedByUserId=input.ownerUserId;
  const booking=await Booking.findOne(q).session(session);if(!booking)return;
  const operation=await FlightOperation.findOne({organizationId:input.organizationId,flightId:booking.flightId,status:{$in:['scheduled','boarding']}}).session(session).select('_id');
  const flight=operation?await Flight.findOne({_id:booking.flightId,scheduledDepartureAt:{$gt:new Date()}}).session(session).select('_id'):null;
  if(!operation||!flight)throw domainError('CheckInUnavailableError','Check-in is unavailable because the flight is not open for check-in.');
  const tickets=await Ticket.find({organizationId:input.organizationId,bookingId:booking._id,status:'issued'}).session(session).sort({passengerIndex:1});
  if(tickets.length!==booking.passengerCount)throw domainError('TicketConsistencyError','Every passenger must have a valid issued ticket before check-in.');
  const passes=[];
  for(const ticket of tickets){
   const pass=await BoardingPass.findOne({organizationId:input.organizationId,ticketId:ticket._id}).session(session);
   if(pass){if(pass.status==='void')throw domainError('BoardingPassVoidedError','A void boarding pass cannot be checked in.');passes.push(pass.toObject());continue;}
   const created=await BoardingPass.create([{organizationId:input.organizationId,bookingId:booking._id,ticketId:ticket._id,flightId:booking.flightId,passengerIndex:ticket.passengerIndex,passReference:randomBytes(12).toString('hex').toUpperCase(),status:'checked_in',checkedInAt:new Date(),checkedInBy:input.actorUserId}],{session});
   const createdPass=created[0];if(!createdPass)throw domainError('BoardingPassCreationError','Boarding pass could not be created.');
   await CheckInEvent.create([{organizationId:input.organizationId,bookingId:booking._id,ticketId:ticket._id,boardingPassId:createdPass._id,actorUserId:input.actorUserId,eventType:'passenger_checked_in'}],{session});
   passes.push(createdPass.toObject());
  }result=passes;
 });return result;}finally{await session.endSession();}
}
export async function listBoardingPasses(input:{organizationId:string;bookingId:string;ownerUserId?:string}){
 const q:Record<string,unknown>={_id:input.bookingId,organizationId:input.organizationId};if(input.ownerUserId)q.bookedByUserId=input.ownerUserId;
 const booking=await Booking.findOne(q).select('_id');if(!booking)return null;
 return BoardingPass.find({organizationId:input.organizationId,bookingId:booking._id}).sort({passengerIndex:1}).lean();
}
export async function boardPassenger(input:{organizationId:string;boardingPassId:string;actorUserId:string}){
 const session=await mongoose.startSession();
 try{let result:unknown=null;await session.withTransaction(async()=>{
  const pass=await BoardingPass.findOne({_id:input.boardingPassId,organizationId:input.organizationId,status:'checked_in'}).session(session);if(!pass)return;
  const operation=await FlightOperation.findOne({organizationId:input.organizationId,flightId:pass.flightId,status:'boarding'}).session(session).select('_id');
  if(!operation)throw domainError('BoardingUnavailableError','Passenger boarding requires the tenant flight operation to be in boarding status.');
  pass.status='boarded';pass.boardedAt=new Date();pass.boardedBy=new mongoose.Types.ObjectId(input.actorUserId);await pass.save({session});
  await CheckInEvent.create([{organizationId:input.organizationId,bookingId:pass.bookingId,ticketId:pass.ticketId,boardingPassId:pass._id,actorUserId:input.actorUserId,eventType:'passenger_boarded'}],{session});
  result=pass.toObject();
 });return result;}finally{await session.endSession();}
}
export async function getCheckInEvents(input:{organizationId:string;bookingId:string;ownerUserId?:string}){
 const q:Record<string,unknown>={_id:input.bookingId,organizationId:input.organizationId};if(input.ownerUserId)q.bookedByUserId=input.ownerUserId;
 const booking=await Booking.findOne(q).select('_id');if(!booking)return null;
 return CheckInEvent.find({organizationId:input.organizationId,bookingId:booking._id}).sort({occurredAt:1}).lean();
}
