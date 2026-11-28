import { Schema, model } from 'mongoose';
export const airportResourceTypes = ['gate', 'remote_stand'] as const;
export const airportResourceStatuses = ['available', 'closed', 'maintenance'] as const;
export const gateAllocationStatuses = ['planned', 'confirmed', 'active', 'released', 'cancelled'] as const;
const resourceSchema = new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:'Organization',required:true,immutable:true},
 airportId:{type:Schema.Types.ObjectId,ref:'Airport',required:true,immutable:true},
 code:{type:String,required:true,trim:true,uppercase:true,minlength:1,maxlength:24},
 type:{type:String,enum:airportResourceTypes,required:true,immutable:true},
 terminal:{type:String,trim:true,maxlength:40},
 status:{type:String,enum:airportResourceStatuses,required:true,default:'available'},
 notes:{type:String,trim:true,maxlength:500},
 allocationVersion:{type:Number,required:true,default:0,select:false},
 createdBy:{type:Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
 updatedBy:{type:Schema.Types.ObjectId,ref:'User',required:true},
},{timestamps:true,versionKey:false,strict:'throw'});
resourceSchema.index({organizationId:1,airportId:1,type:1,code:1},{unique:true});
resourceSchema.index({organizationId:1,airportId:1,status:1,type:1});
const allocationSchema = new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:'Organization',required:true,immutable:true},
 resourceId:{type:Schema.Types.ObjectId,ref:'AirportResource',required:true,immutable:true},
 operationId:{type:Schema.Types.ObjectId,ref:'FlightOperation',required:true,immutable:true},
 flightId:{type:Schema.Types.ObjectId,ref:'Flight',required:true,immutable:true},
 startAt:{type:Date,required:true,immutable:true},endAt:{type:Date,required:true,immutable:true},
 status:{type:String,enum:gateAllocationStatuses,required:true,default:'planned'},
 note:{type:String,trim:true,maxlength:500},
 createdBy:{type:Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
 updatedBy:{type:Schema.Types.ObjectId,ref:'User',required:true},
},{timestamps:true,versionKey:false,strict:'throw'});
allocationSchema.index({organizationId:1,resourceId:1,startAt:1,endAt:1,status:1});
allocationSchema.index({organizationId:1,operationId:1,status:1});
allocationSchema.index({organizationId:1,flightId:1,startAt:1});
const eventSchema = new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:'Organization',required:true,immutable:true},
 resourceId:{type:Schema.Types.ObjectId,ref:'AirportResource',immutable:true},
 allocationId:{type:Schema.Types.ObjectId,ref:'GateAllocation',immutable:true},
 operationId:{type:Schema.Types.ObjectId,ref:'FlightOperation'},
 actorUserId:{type:Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
 eventType:{type:String,enum:['resource_created','resource_status_changed','allocation_created','allocation_status_changed'],required:true,immutable:true},
 previousStatus:{type:String},nextStatus:{type:String},details:{type:Schema.Types.Mixed,default:{}},
 note:{type:String,trim:true,maxlength:500},
 occurredAt:{type:Date,required:true,default:Date.now,immutable:true},
},{versionKey:false,strict:'throw'});
eventSchema.index({organizationId:1,resourceId:1,occurredAt:1});
eventSchema.index({organizationId:1,allocationId:1,occurredAt:1});
eventSchema.pre(['updateOne','updateMany','findOneAndUpdate','deleteOne','deleteMany','findOneAndDelete'],function rejectMutation(){throw new Error('Airport resource events are append-only.');});
export const AirportResource=model('AirportResource',resourceSchema);
export const GateAllocation=model('GateAllocation',allocationSchema);
export const AirportResourceEvent=model('AirportResourceEvent',eventSchema);
