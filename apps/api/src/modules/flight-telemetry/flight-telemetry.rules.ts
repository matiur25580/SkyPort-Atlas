export type TelemetryFreshness='fresh'|'stale'|'future-dated';
export function getTelemetryFreshness(observedAt:Date,now=new Date(),maxAgeSeconds=180):TelemetryFreshness{
 const age=now.getTime()-observedAt.getTime();
 if(age < -30_000)return 'future-dated';
 return age>maxAgeSeconds*1000?'stale':'fresh';
}
export function isTrackableOperationStatus(status:string):boolean{return ['departed','in_air','landed'].includes(status);}
