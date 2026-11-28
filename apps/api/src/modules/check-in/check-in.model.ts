import { Schema, model } from 'mongoose';
const boardingPassSchema = new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:'Organization',required:true,immutable:true},
 bookingId:{type:Schema.Types.ObjectId,ref:'Booking',required:true,immutable:true},
 ticketId:{type:Schema.Types.ObjectId,ref:'Ticket',required:true,immutable:true},
 flightId:{type:Schema.Types.ObjectId,ref:'Flight',required:true,immutable:true},
 passengerIndex:{type:Number,required:true,min:0,max:8,immutable:true},
 passReference:{type:String,required:true,unique:true,immutable:true},
 status:{type:String,enum:['checked_in','boarded','void'],required:true,default:'checked_in'},
 checkedInAt:{type:Date,required:true,immutable:true},
 checkedInBy:{type:Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
 boardedAt:Date, boardedBy:{type:Schema.Types.ObjectId,ref:'User'}
},{timestamps:true,versionKey:false});
boardingPassSchema.index({organizationId:1,ticketId:1},{unique:true});
boardingPassSchema.index({organizationId:1,bookingId:1,passengerIndex:1});
boardingPassSchema.index({organizationId:1,flightId:1,status:1});
export const BoardingPass=model('BoardingPass',boardingPassSchema);
const checkInEventSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:'Organization',required:true,immutable:true},
 bookingId:{type:Schema.Types.ObjectId,ref:'Booking',required:true,immutable:true},
 ticketId:{type:Schema.Types.ObjectId,ref:'Ticket',required:true,immutable:true},
 boardingPassId:{type:Schema.Types.ObjectId,ref:'BoardingPass',required:true,immutable:true},
 actorUserId:{type:Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
 eventType:{type:String,enum:['passenger_checked_in','passenger_boarded'],required:true,immutable:true},
 occurredAt:{type:Date,default:Date.now,required:true,immutable:true}
},{versionKey:false,strict:'throw'});
checkInEventSchema.index({organizationId:1,bookingId:1,occurredAt:1});
checkInEventSchema.index({organizationId:1,ticketId:1,occurredAt:1});
export const CheckInEvent=model('CheckInEvent',checkInEventSchema);
