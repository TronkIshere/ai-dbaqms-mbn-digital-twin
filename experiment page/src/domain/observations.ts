import type { Capability } from './profiles';
import { ambientCO2, density, flowFor, hasFault, lastAmbient, lightFor, manualOf, power, profileOf, supportOf, type ManualKind, type Node, type Simulation } from './simulation';

export type Availability='VALID'|'NOT_INSTALLED'|'NOT_SUPPORTED'|'NOT_APPLICABLE'|'NOT_MEASURED'|'MISSING'|'STALE'|'INVALID';
export type Observable='waterTemp'|'light'|'ph'|'flow'|'od'|'volume'|'power';
export type Observation={status:Availability;source:'ONLINE'|'MANUAL'|null;value:number|null;at:number|null;age:number|null;evidence:string|null;stage?:'INITIAL'|'ROUTINE';method?:string};
const map:Record<Observable,{online:Capability;manual?:ManualKind;read:(s:Simulation,n:Node)=>number}>={
  waterTemp:{online:'water_temperature',read:s=>s.settings.waterTemp},
  light:{online:'light_intensity',read:lightFor},
  ph:{online:'online_ph',manual:'ph',read:(_,n)=>n.ph},
  flow:{online:'gas_flow_sensor',manual:'flow',read:flowFor},
  od:{online:'culture_model',manual:'od',read:(s,n)=>density(n)*s.settings.odFactor},
  volume:{online:'water_level_sensor',read:(_,n)=>n.volume},
  power:{online:'power_sensor',read:power},
};
export const nodeOffline=(s:Simulation,n:Node)=>(n.hub===0&&hasFault(s,'shared','0'))||(n.id==='BN-001'&&hasFault(s,'offline',n.id));
/** What the installed hardware or a person reported. Simulator state that nothing measures is never returned. */
export function observe(s:Simulation,n:Node,key:Observable):Observation {
  const {online,manual,read}=map[key];
  const empty={source:null,value:null,at:null,age:null,evidence:null};
  const support=supportOf(s,n,online);
  if(support==='ONLINE') return nodeOffline(s,n)?{...empty,status:'MISSING',source:'ONLINE'}:
    {status:'VALID',source:'ONLINE',value:read(s,n),at:s.clock,age:0,evidence:null};
  const manualSupport=manual&&supportOf(s,n,`manual_${manual}`);
  if(!manual||manualSupport!=='MANUAL') return {...empty,status:(manualSupport??support) as Availability};
  const [r]=manualOf(s,n,manual);
  if(!r) return {...empty,status:'NOT_MEASURED'};
  const age=s.clock-r.at;
  return {status:r.quality==='INVALID'?'INVALID':age>profileOf(s).monitoring.manualHours*3600?'STALE':'VALID',
    source:'MANUAL',value:r.value,at:r.at,age,evidence:r.id,stage:r.stage,method:r.method};
}
/** Latest ambient session of a Hub that has an ambient channel. */
export function ambientReading(s:Simulation,hub=0) {
  const session=lastAmbient(s,hub);
  const age=session?s.clock-session.time:null;
  const status:Availability=!session?'NOT_MEASURED':session.validity==='INVALID'?'INVALID':age!>profileOf(s).monitoring.referenceGapSeconds?'STALE':'VALID';
  return {status,session,age};
}
/** Ambient CO₂ the operator may see. Profiles that sample ambient air never show the hidden simulator value. */
export function reportedAmbient(s:Simulation) {
  if(!profileOf(s).sampling.ambientChannel) return ambientCO2(s);
  const {status,session}=ambientReading(s);
  return status==='VALID'?session!.co2:null;
}
