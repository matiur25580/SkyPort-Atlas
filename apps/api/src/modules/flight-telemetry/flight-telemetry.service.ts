import { Types } from 'mongoose';
import {FlightOperation} from '../flight-operations/flight-operation.model.js';
import {FlightTelemetry} from './flight-telemetry.model.js';
import {analyzeTelemetryTrack,getTelemetryFreshness,isTrackableOperationStatus} from './flight-telemetry.rules.js';
const freshnessWindowSeconds=180;
export async function recordFlightTelemetry(input:{organizationId:string;userId:string;operationId:string;sourceName:string;sourceRecordId?:string;classification:'operator-entered'|'simulated';observedAt:Date;latitude:number;longitude:number;altitudeFeet?:number;groundSpeedKnots?:number;headingDegrees?:number;onGround?:boolean;}){
 const operation=await FlightOperation.findOne({_id:input.operationId,organizationId:input.organizationId}).select('_id status');
 if(!operation||!isTrackableOperationStatus(operation.status))return null;
 const {userId,...observation}=input;
 const record=await FlightTelemetry.create({...observation,recordedBy:userId});
 return {...record.toObject(),freshness:getTelemetryFreshness(record.observedAt,new Date(),freshnessWindowSeconds)};
}
export async function listFlightTelemetry(input:{organizationId:string;operationId?:string;classification?:string;page:number;limit:number;}){
 const filter:Record<string,unknown>={organizationId:input.organizationId};
 if(input.operationId)filter.operationId=input.operationId;if(input.classification)filter.classification=input.classification;
 const skip=(input.page-1)*input.limit;
 const [records,total]=await Promise.all([FlightTelemetry.find(filter).sort({observedAt:-1,_id:-1}).skip(skip).limit(input.limit).lean(),FlightTelemetry.countDocuments(filter)]);
 const now=new Date();
 return {items:records.map(record=>({...record,freshness:getTelemetryFreshness(record.observedAt,now,freshnessWindowSeconds)})),pagination:{page:input.page,limit:input.limit,total,totalPages:Math.ceil(total/input.limit)},freshnessWindowSeconds};
}
export async function getLatestFlightTelemetry(organizationId:string,operationId:string){
 const operation=await FlightOperation.findOne({_id:operationId,organizationId}).select('_id status');if(!operation)return null;
 const latest=await FlightTelemetry.findOne({organizationId,operationId}).sort({observedAt:-1,_id:-1}).lean();
 return {operationId,operationStatus:operation.status,latest:latest?{...latest,freshness:getTelemetryFreshness(latest.observedAt,new Date(),freshnessWindowSeconds)}:null,freshnessWindowSeconds};
}
export function buildTelemetryProviderReadinessPipeline(organizationId:string){
 return [
  {$match:{organizationId:new Types.ObjectId(organizationId)}},
  {$group:{_id:'$classification',records:{$sum:1},latestObservedAt:{$max:'$observedAt'}}},
 ];
}
export async function getTelemetryProviderReadiness(organizationId:string){
 const counts=await FlightTelemetry.aggregate(buildTelemetryProviderReadinessPipeline(organizationId));
 return {mode:'provider-adapter-ready',configuredProviders:[],integrationsEnabled:false,freshnessWindowSeconds,classifications:counts.map(item=>({classification:item._id,records:item.records,latestObservedAt:item.latestObservedAt})),note:'No external aircraft-position provider is configured. Records are operator-entered or simulated unless a future verified adapter writes provider-sourced observations.'};
}

export async function getFlightTelemetryInsights(organizationId:string,operationId:string){
 const operation=await FlightOperation.findOne({_id:operationId,organizationId}).select('_id status');
 if(!operation)return null;
 const records=await FlightTelemetry.find({organizationId,operationId}).sort({observedAt:1,_id:1}).limit(1000).lean();
 const analysis=analyzeTelemetryTrack(records.map(record=>({
  observedAt:record.observedAt,latitude:record.latitude,longitude:record.longitude,
  groundSpeedKnots:record.groundSpeedKnots,altitudeFeet:record.altitudeFeet,onGround:record.onGround,
  classification:record.classification,
 })));
 return {operationId,operationStatus:operation.status,...analysis,provenance:{source:'stored SkyPort Atlas telemetry observations',liveProviderConnected:false,note:'Signals are deterministic data-quality heuristics, not flight-safety alerts.'},limit:1000};
}
