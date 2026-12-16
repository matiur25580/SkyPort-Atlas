import { Schema, model, type InferSchemaType } from 'mongoose';
export const telemetryClassifications = ['operator-entered', 'simulated', 'provider-sourced'] as const;
const schema = new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:'Organization',required:true,immutable:true},
 operationId:{type:Schema.Types.ObjectId,ref:'FlightOperation',required:true,immutable:true},
 sourceName:{type:String,required:true,trim:true,maxlength:120,immutable:true},
 sourceRecordId:{type:String,trim:true,maxlength:180,immutable:true},
 classification:{type:String,enum:telemetryClassifications,required:true,immutable:true},
 observedAt:{type:Date,required:true,immutable:true},
 latitude:{type:Number,required:true,min:-90,max:90,immutable:true},
 longitude:{type:Number,required:true,min:-180,max:180,immutable:true},
 altitudeFeet:{type:Number,min:-2000,max:100000,immutable:true},
 groundSpeedKnots:{type:Number,min:0,max:1200,immutable:true},
 headingDegrees:{type:Number,min:0,max:359.9,immutable:true},
 onGround:{type:Boolean,immutable:true},
 recordedBy:{type:Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
},{timestamps:true,versionKey:false});
schema.index({organizationId:1,operationId:1,observedAt:-1});
schema.index({organizationId:1,classification:1,observedAt:-1});
schema.index({organizationId:1,sourceName:1,sourceRecordId:1},{unique:true,partialFilterExpression:{sourceRecordId:{$type:'string'}}});
export type FlightTelemetryDocument=InferSchemaType<typeof schema>;
export const FlightTelemetry=model('FlightTelemetry',schema);
