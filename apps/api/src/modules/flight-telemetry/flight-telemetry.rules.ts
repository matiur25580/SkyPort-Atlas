export type TelemetryFreshness='fresh'|'stale'|'future-dated';
export function getTelemetryFreshness(observedAt:Date,now=new Date(),maxAgeSeconds=180):TelemetryFreshness{
 const age=now.getTime()-observedAt.getTime();
 if(age < -30_000)return 'future-dated';
 return age>maxAgeSeconds*1000?'stale':'fresh';
}
export function isTrackableOperationStatus(status:string):boolean{return ['departed','in_air','landed'].includes(status);}
export type TrackPoint={observedAt:Date|string;latitude:number;longitude:number;groundSpeedKnots?:number|null;altitudeFeet?:number|null;onGround?:boolean|null;classification:string;};
export type TrackSignal={code:'implausible_ground_speed'|'reported_speed_mismatch'|'altitude_discontinuity'|'observation_gap';severity:'warning'|'info';from:string;to:string;message:string;};
const earthRadiusKm=6371.0088;
function distanceKm(a:TrackPoint,b:TrackPoint){
 const rad=(v:number)=>v*Math.PI/180,lat1=rad(a.latitude),lat2=rad(b.latitude);
 const dLat=lat2-lat1,dLon=rad(b.longitude-a.longitude);
 const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
 return 2*earthRadiusKm*Math.asin(Math.min(1,Math.sqrt(h)));
}
export function analyzeTelemetryTrack(points:TrackPoint[]){
 const ordered=[...points].sort((a,b)=>new Date(a.observedAt).getTime()-new Date(b.observedAt).getTime());
 const signals:TrackSignal[]=[];
 for(let i=1;i<ordered.length;i++){
  const prev=ordered[i-1]!,current=ordered[i]!;
  const from=new Date(prev.observedAt).toISOString(),to=new Date(current.observedAt).toISOString();
  const seconds=(new Date(to).getTime()-new Date(from).getTime())/1000;
  if(seconds<=0)continue;
  if(seconds>900)signals.push({code:'observation_gap',severity:'info',from,to,message:`There is a ${Math.round(seconds/60)} minute gap between observations.`});
  const derivedKnots=distanceKm(prev,current)/seconds*1943.844;
  if(derivedKnots>750)signals.push({code:'implausible_ground_speed',severity:'warning',from,to,message:`Position delta implies about ${Math.round(derivedKnots)} knots; review source, timestamps, and coordinates.`});
  if(current.groundSpeedKnots!==undefined&&Math.abs(derivedKnots-current.groundSpeedKnots)>250&&derivedKnots>80){
   signals.push({code:'reported_speed_mismatch',severity:'warning',from,to,message:`Position-derived speed (${Math.round(derivedKnots)} kt) differs from reported speed (${Math.round(current.groundSpeedKnots)} kt) by more than 250 kt.`});
  }
  if(prev.altitudeFeet!==undefined&&current.altitudeFeet!==undefined&&Math.abs(current.altitudeFeet-prev.altitudeFeet)/seconds*60>12000){
   signals.push({code:'altitude_discontinuity',severity:'warning',from,to,message:'Altitude changes by more than 12,000 feet per minute; review observation quality.'});
  }
 }
 return {points:ordered,signals,summary:{observations:ordered.length,signalCount:signals.length,warningCount:signals.filter(s=>s.severity==='warning').length,infoCount:signals.filter(s=>s.severity==='info').length,sourceClassifications:[...new Set(ordered.map(p=>p.classification))]}};
}
