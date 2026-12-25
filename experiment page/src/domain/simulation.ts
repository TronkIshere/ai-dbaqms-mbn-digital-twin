import { clamp, defaults, keys, limit, type Fault, type Parameter, type Scenario, type Settings } from './config';
import { installed, selected, supportedChoice, type Selection, type Slot } from './hardware';
import { capabilitiesFor, hardwareProfiles, isReported, type Capability, type ProfileId } from './profiles';
import { evaluate, type Alert, type RuleMemory } from './rules';

const DAY = 86400;
export const tickSeconds = 5;
export const phases = ['IDLE','SELECT_NODE','SWITCH_VALVE','PURGE','STABILIZE','SAMPLE','VALIDATE','PUBLISH','NEXT_NODE','ERROR'] as const;
export type Phase = typeof phases[number];
export type Flag = 'BELOW_QUANTIFICATION'|'O2_UNRESOLVED'|'CARRYOVER'|'PURGE_SHORT'|'UNSTABLE'|'OUT_OF_RANGE'|'FLOW_LOST'|'CALIBRATION_DRIFT'|'AMBIENT_UNSTABLE'|'REFERENCE_MISSING'|'SENSOR_TIMEOUT'|'CHAMBER_TRH';
export type Node = {
  id: string; batch: string | null; hub: number; blank: boolean; active: boolean; mass: number;
  volume: number; nutrients: number; age: number; ph: number; lastService: number; cleanAt: number; previousDensity: number;
};
export type Gas = {
  nodeId: string; hubId: string; time: number; id: string; batch: string|null;
  idealIn: number; idealOut: number; observedIn: number|null; observedOut: number; correctedIn: number|null; correctedOut: number;
  delta: number|null; idealDelta: number; idealRate: number; reportedRate: number|null; efficiency: number|null;
  uncertainty: number; oxygen: number|null; flow: number|null; flags: Flag[]; cal: string; quantified: boolean;
  reference?: {before:string|null;after:string|null;driftPpm:number|null};
};
export const AMBIENT_SOURCE='ENV-01';
/** One valve-selected sample from the shared chamber. Only profiles with an ambient channel create these. */
export type Session = {
  id:string; hubId:string; sourceId:string; sourceType:'AMBIENT'|'ALGAE'|'CONTROL'; channelId:string; time:number;
  co2:number|null; gasTemp:number|null; gasHumidity:number|null; samplingState:Phase; stabilized:boolean;
  flags:Flag[]; validity:'VALID'|'INVALID';
};
export type ManualKind='ph'|'flow'|'od';
export type ManualRecord={id:string;nodeId:string;batch:string|null;kind:ManualKind;at:number;value:number;method:string;stage:'INITIAL'|'ROUTINE';quality:'VALID'|'INVALID'};
export type Hub = { selected: string|null; phase: Phase; remaining: number; duration: number; cursor: number;
  manual: boolean; queued: string|null; draft: Gas|null; previous: Gas|null; sessionStart: number; lastCycle: number|null;
  lastSource: string|null; session: Session|null; pending: Gas|null; residual: {ideal:number;observed:number}|null };
export type EventKind = 'scenario'|'phase'|'measurement'|'maintenance'|'configuration'|'alert'|'recovery'|'command'|'telemetry';
export type Event = { id:string; kind:EventKind; at:number; code:string; nodeId?:string; related?:string };
export type Metric = 'co2'|'co2In'|'co2Out'|'delta'|'rate'|'oxygen'|'pm25'|'pm10'|'waterTemp'|'ph'|'flow'|'light'|'density'|'od'|'volume'|'nutrients'|'filter'|'power'|'health'|'quality'|'maintenance'|'gasTemp'|'gasHumidity';
export type Frame = { at: number; nodes: Record<string,Partial<Record<Metric,number|null>>> };
export type Simulation = {
  hardwareProfile:ProfileId; sessions:Session[]; manuals:ManualRecord[];
  scenario:Scenario; settings:Settings; parts:Selection; faults:Fault[]; nodes:Node[]; hubs:Hub[];
  clock:number; rng:number; serial:number; nextNode:number; pmEnabled:boolean; room:boolean;
  roomCO2:number; roomPM:number; filterLoad:number; filterAge:number; calibration:number; calibratedAt:number;
  measurements:Record<string,Gas>; events:Event[]; history:Frame[]; alerts:Alert[]; memory:Record<string,RuleMemory>;
  removedFaults:Partial<Record<Fault,string[]>>; overrides:Record<string,Partial<Pick<Settings,'ledPower'|'flow'>>>;
};
export type Action = 'water'|'medium'|'harvest'|'replace'|'batch'|'clean'|'inspect'|'filter'|'calibrate'|'repair'|'hardware';
export type GrowthPhase = 'BLANK'|'LAG'|'EXPONENTIAL'|'STATIONARY'|'DECLINE';
export type Maintenance = { key:Action; hours:number|null; reason:string };
const EMPTY_HUB: Hub = {selected:null,phase:'IDLE',remaining:5,duration:5,cursor:-1,manual:false,queued:null,draft:null,previous:null,sessionStart:0,lastCycle:null,
  lastSource:null,session:null,pending:null,residual:null};
const round = (x:number, d=2) => Number(x.toFixed(d));
export const hubId = (index:number) => 'HUB-'+String(index+1).padStart(2,'0');
const nodeId = (n:number) => 'BN-'+String(n).padStart(3,'0');
export const hour = (s:Simulation) => (s.scenario.startHour+s.clock/3600)%24;
export const isLight = (s:Simulation) => ((hour(s)+18)%24) < s.settings.photoperiod;
export const density = (n:Node) => n.mass/Math.max(.1,n.volume);
export const hasFault = (s:Simulation,f:Fault,id?:string) => s.faults.includes(f) && (id===undefined || !s.removedFaults[f]?.includes(id));
export const profileOf = (s:Simulation) => hardwareProfiles[s.hardwareProfile];
export const supportOf = (s:Simulation,n:Node,key:Capability) => capabilitiesFor(s.hardwareProfile,n.blank)[key];
export const reports = (s:Simulation,n:Node,key:Capability) => isReported(supportOf(s,n,key));
const hubDown = (s:Simulation,index:number) => hasFault(s,'hub',String(index))||(index===0&&hasFault(s,'shared',String(index)));
/** A control vessel without its own controller loses LED and aeration drive together with the Hub. */
export const actuated = (s:Simulation,n:Node) => !(n.blank&&profileOf(s).controlDriver==='hub'&&hubDown(s,n.hub));
const totalFlow = (n:Node,s:Simulation) => s.overrides[n.id]?.flow ?? s.settings.flow;
export function flowFor(s:Simulation,n:Node) {
  if ((n.id==='BN-001'&&hasFault(s,'pump',n.id)) || s.parts.driver==='no-driver' || !actuated(s,n)) return 0;
  const imbalance = n.id.endsWith('2') ? 1 - s.settings.imbalance/100 : 1;
  const requested = totalFlow(n,s)*s.settings.pumpPower/100*imbalance*(n.active?1:.3)/(1+s.settings.resistance);
  return Math.min(requested,selected(s.parts,'pump').maxFlow??0);
}
export function lightFor(s:Simulation,n:Node) {
  const ledPower=s.overrides[n.id]?.ledPower??s.settings.ledPower;
  return isLight(s)&&actuated(s,n)&&!(n.id==='BN-001'&&hasFault(s,'led',n.id)) ? s.settings.light*ledPower/100 : 0;
}
export const primaryExhaust = () => true;
export const valveAt = (s:Simulation,n:Node) => channelState(s,n.hub,n.id);
export function channelState(s:Simulation,hub:number,source:string) {
  const h=s.hubs[hub];
  if (!h || h.selected!==source) return 'CLOSED';
  if (source==='BN-001' && hasFault(s,'valve',source)) return 'STUCK';
  if (hubDown(s,hub)) return 'CLOSED';
  if (h.phase==='SWITCH_VALVE') return 'OPENING';
  if (['PURGE','STABILIZE','SAMPLE'].includes(h.phase)) return 'OPEN';
  if (h.phase==='VALIDATE') return 'CLOSING';
  return 'CLOSED';
}
export const sampleFlowFor = (s:Simulation) => Math.min(s.settings.sampleFlow/(1+s.settings.tubeResistance),selected(s.parts,'samplePump').maxFlow??0);
/** Selector valves of a Hub in channel order. The ambient channel exists only where the profile installs it. */
export const channels = (s:Simulation,hub:number) => [...(profileOf(s).sampling.ambientChannel?[AMBIENT_SOURCE]:[]),...s.nodes.filter(n=>n.hub===hub).map(n=>n.id)]
  .map((source,i)=>({id:'CH-'+(i+1),source}));
export const samplingOpen = (s:Simulation,n:Node) => valveAt(s,n)==='OPEN'&&sampleFlowFor(s)>0;
export const ambientCO2 = (s:Simulation) => Math.max(0,(s.room?s.roomCO2:s.settings.co2)+(hasFault(s,'swing')?90*Math.sin(s.clock/400):0));
export const ambientPM = (s:Simulation) => s.room?s.roomPM:s.settings.pm25;
export function particleFilter(s:Simulation) {
  const load = s.filterLoad/100;
  const drop = s.settings.drop*(1+3*load**2);
  const maxFlow = Math.min(selected(s.parts,'filter').maxFlow??0,selected(s.parts,'fan').maxFlow??0);
  const flow = s.pmEnabled ? Math.min(s.settings.dryFlow,maxFlow)*s.settings.fan/100/(1+drop/170) : 0;
  const effectiveness = flow>0 ? s.settings.efficiency/100*(1-s.settings.bypass/100)*(1-.35*load) : 0;
  const inletPM25 = Math.max(0,ambientPM(s)+s.settings.pmInBias);
  const outletPM25 = Math.max(0,ambientPM(s)*(1-effectiveness)+s.settings.pmOutBias);
  return {flow,effectiveness,inletPM25,outletPM25,drop,cadr:flow*effectiveness};
}
export function power(s:Simulation, node?:Node) {
  const nodePower=(n:Node)=>(reports(s,n,'controller')?selected(s.parts,'mcu').watts??1:0)+(selected(s.parts,'pump').watts??0)*Math.min(1,flowFor(s,n)/Math.max(.1,totalFlow(n,s)))+(lightFor(s,n)>0?(selected(s.parts,'led').watts??0)*(s.overrides[n.id]?.ledPower??s.settings.ledPower)/100:0);
  if(node) return nodePower(node);
  return s.nodes.reduce((sum,n)=>sum+nodePower(n),0)+s.hubs.reduce((sum,h)=>sum+1+(['PURGE','STABILIZE','SAMPLE'].includes(h.phase)?(selected(s.parts,'valve').watts??0)+(selected(s.parts,'samplePump').watts??0):0),0)+(s.pmEnabled?(selected(s.parts,'fan').watts??0)*s.settings.fan/100:0);
}

export function phaseOf(s:Simulation,n:Node):GrowthPhase {
  if (n.blank) return 'BLANK';
  if (n.age<2.5) return 'LAG';
  if (n.age>22 || n.nutrients<8 || s.settings.stress>65) return 'DECLINE';
  if (density(n)>1.1 || n.nutrients<28) return 'STATIONARY';
  return 'EXPONENTIAL';
}
export function biologyScore(s:Simulation,n:Node) {
  if(n.blank) return null;
  const t=s.settings.waterTemp;
  return Math.round(clamp(100-1.5*Math.abs(t-25.5)**1.5-10*Math.abs(n.ph-7.1)-s.settings.stress*.55
    -Math.max(0,40-n.nutrients)*.55-Math.max(0,n.age-14)*1.5-Math.max(0,.55-flowFor(s,n))*33
    -Math.max(0, .80-n.volume/s.settings.liquidVolume)*50,0,100));
}
function evaporation(s:Simulation,n:Node) {
  return s.settings.evaporation/1000*Math.sqrt(Math.max(0,(100-s.settings.humidity)/45))*(.7+.3*flowFor(s,n))*(Math.max(0,s.settings.waterTemp-10)/15);
}
export function maintenance(s:Simulation,n:Node):Maintenance[] {
  const volumeLimit=s.settings.liquidVolume*.75;
  const evap=evaporation(s,n);
  const since=(s.clock-n.lastService)/3600;
  const score=reports(s,n,'culture_model')?biologyScore(s,n):null;
  const nutrientUse=Math.max(.1,density(n)*1.5);
  return [
    {key:'water',hours:evap>0&&reports(s,n,'water_level_sensor')?Math.max(0,24*(n.volume-volumeLimit)/evap):null,reason:'EVAPORATION'},
    {key:'inspect',hours:Math.max(0,s.settings.maintenanceDays*24-since),reason:'SERVICE_AGE'},
    {key:'batch',hours:n.blank?null:Math.max(0,24*(28-n.age)),reason:'BATCH_AGE'},
    {key:'medium',hours:n.blank||!reports(s,n,'culture_model')?null:Math.max(0,24*(n.nutrients-25)/nutrientUse),reason:'NUTRIENT'},
    {key:'harvest',hours:n.blank||score===null||score<55?null:Math.max(0,24*Math.log(1.2/Math.max(.01,density(n)))/.22),reason:'DENSITY'},
    {key:'replace',hours:n.blank?null:Math.max(0,(30-n.age)*24*((score??100)<65?.5:1)),reason:'BIO_STRESS'},
    {key:'clean',hours:Math.max(0,30*24-(s.clock-n.cleanAt)/3600),reason:'CLEAN_AGE'},
    {key:'calibrate',hours:hasFault(s,'drift')?0:Math.max(0,14*24-(s.clock-s.calibratedAt)/3600),reason:'CALIBRATION'},
    {key:'filter',hours:s.pmEnabled?Math.max(0,Math.min((80-s.filterLoad)/.15,(30-s.filterAge)*24)):null,reason:'FILTER_LOAD'},
    {key:'repair',hours:!reports(s,n,'gas_flow_sensor')?null:flowFor(s,n)<.4?0:Math.max(0,14*24-since),reason:'PUMP_FLOW'},
  ];
}

function grow(s:Simulation,days:number) {
  const p=s.settings;
  for (const n of s.nodes) {
    const age=n.age;
    const phase=phaseOf(s,n);
    const light=lightFor(s,n);
    const biomass=density(n);
    const temp=Math.exp(-(((p.waterTemp-26)/7)**2));
    const acidity=Math.exp(-(((n.ph-7.1)/1.35)**2));
    const illumination=clamp(light/(light+1400)*Math.exp(-Math.max(0,light-5500)/5400)/(1+biomass*.6),0,1);
    const nutrients=clamp(n.nutrients/55,0,1);
    const capacity=1.5*n.volume;
    const flow=flowFor(s,n);
    const oxygenFactor=clamp(p.do/5,0,1);
    const mixing=clamp((p.mixing/100)*(flow+.2)+p.recirculation*.3,0,1);
    const co2Factor=clamp(ambientCO2(s)/470,.25,1.2);
    const rate=(phase==='LAG'?.19:.62)*temp*acidity*illumination*nutrients*mixing*co2Factor*(1-p.stress/115);
    const loss=(light===0?.026:.005)+(phase==='DECLINE'?.14:0)+(1-oxygenFactor)*.035;
    if (!n.blank) {
      n.mass=clamp(n.mass+days*(rate*n.mass*(1-n.mass/Math.max(.1,capacity))-loss*n.mass),0,capacity*1.8);
      n.nutrients=clamp(n.nutrients-days*(Math.max(0,rate)*biomass*3+biomass*.18),0,100);
      n.age=age+days;
    }
    n.volume=clamp(n.volume-days*(evaporation(s,n)+(hasFault(s,'leak',n.id)&&n.id==='BN-001'?1.8:0)),.15,8);
    n.ph=clamp(n.ph+(p.ph-n.ph)*Math.min(1,days*12)+(light>0&&!n.blank?.04:-.015)*days,4,10);
  }
}
export function gasMass(flowLpm:number,deltaPpm:number,temperatureC:number,pressureKpa:number) {
  return flowLpm * deltaPpm * 1e-6 * pressureKpa / (8.314462618*(temperatureC+273.15))*44.01*60;
}
function co2Tolerance(s:Simulation,ppm:number) {
  if (s.parts.co2==='scd41') return ppm<=1000?50+.025*ppm:ppm<=2000?50+.03*ppm:40+.05*ppm;
  return selected(s.parts,'co2').tolerance??100;
}
function signal(s:Simulation,n:Node) {
  const flow=flowFor(s,n);
  if(flow<=0) return 0;
  const blank=5*(ambientCO2(s)/480);
  if(n.blank) return blank;
  const biomass=density(n);
  const lighting=lightFor(s,n);
  const biological=lighting>0 ? 88*biomass*Math.min(1,lighting/2500)*(biologyScore(s,n)??0)/100 : -37*biomass;
  return blank+biological*Math.min(1.45,1/Math.max(.25,flow));
}
function random(s:Simulation) {
  s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0;
  return s.rng/4294967296;
}
function gaussian(s:Simulation) {
  return Math.sqrt(-2*Math.log(Math.max(1e-10,random(s))))*Math.cos(2*Math.PI*random(s));
}
function gasRead(s:Simulation,n:Node,index:number):Gas {
  const h=s.hubs[index];
  const p=s.settings;
  const flow=flowFor(s,n);
  const idealIn=ambientCO2(s);
  const idealDelta=signal(s,n);
  const idealOut=idealIn-idealDelta;
  const flowSample=sampleFlowFor(s);
  const purgeNeeded=60*.1/Math.max(.001,flowSample)*3;
  const carryMultiplier=Math.exp(-p.purge*flowSample/(60*.1));
  const carry=hasFault(s,'carry')?Math.max(carryMultiplier,.28):carryMultiplier;
  const prior=h.previous?.idealOut??idealIn;
  const noise=p.noise/Math.sqrt(2);
  const offset=hasFault(s,'drift')?32+Math.min(75,(s.clock-s.calibratedAt)/1800):0;
  const resolution=selected(s.parts,'co2').resolution??1;
  const quantize = (value:number) => Math.round(value/resolution)*resolution;
  const observedIn=quantize(idealIn+7+noise*gaussian(s));
  const liveOut=quantize(idealOut+(prior-idealOut)*carry-6+noise*gaussian(s)+offset);
  const observedOut=hasFault(s,'stuck')&&h.previous?h.previous.observedOut:liveOut;
  const correctedIn=observedIn-7, correctedOut=observedOut+6;
  const delta=correctedIn-correctedOut;
  const tolerance=co2Tolerance(s,idealIn);
  const uncertainty=2*Math.hypot(p.noise,resolution/Math.sqrt(6),tolerance/Math.sqrt(3)*.25,Math.abs(prior-idealOut)*carry*.5);
  const oDelta=idealDelta/11000;
  const oxygenSpec=selected(s.parts,'o2').resolution??.15;
  const oxygen=s.parts.o2==='no-o2'||hasFault(s,'oxygen')||Math.abs(oDelta)<oxygenSpec?null:round(p.oxygen+oDelta,3);
  const flags:Flag[]=[];
  if(Math.abs(delta)<Math.max(p.threshold,uncertainty)) flags.push('BELOW_QUANTIFICATION');
  if(oxygen===null) flags.push('O2_UNRESOLVED');
  if(p.purge<purgeNeeded*.75) flags.push('PURGE_SHORT');
  if(hasFault(s,'carry') || (carry>.15&&Math.abs(prior-idealOut)>8)) flags.push('CARRYOVER');
  if(p.stabilize<(selected(s.parts,'co2').response??60)*.8) flags.push('UNSTABLE');
  if(idealIn<400||idealIn>(s.parts.co2==='scd40'?2000:5000)||idealOut<400) flags.push('OUT_OF_RANGE');
  if(flow<=0||flowSample<=0) flags.push('FLOW_LOST');
  if(offset>0||hasFault(s,'stuck')) flags.push('CALIBRATION_DRIFT');
  const report=flags.every(f=>f==='O2_UNRESOLVED');
  return { nodeId:n.id,hubId:hubId(index),quantified:report,time:s.clock,
    id:'MS-'+(index+1)+'-'+s.clock,batch:n.batch,idealIn,idealOut,observedIn,observedOut,correctedIn,correctedOut,
    delta,idealDelta,idealRate:gasMass(flow,idealDelta,p.temp,p.pressure),
    reportedRate:report?gasMass(flow,delta,p.temp,p.pressure):null,efficiency:report?100*delta/correctedIn:null,
    uncertainty,oxygen,flow,flags,cal:'CAL-'+String(s.calibration).padStart(2,'0')};
}

const blocking=(flags:Flag[])=>flags.some(f=>f!=='CHAMBER_TRH'&&f!=='BELOW_QUANTIFICATION');
/** Shared-chamber sample of the selected channel, with the same residual-gas model as the paired Hub. */
function sessionRead(s:Simulation,h:Hub,index:number,n:Node|undefined):Session {
  const p=s.settings;
  const at={id:'MS-'+(index+1)+'-'+s.clock,hubId:hubId(index),sourceId:h.selected!,time:s.clock,samplingState:h.phase,
    sourceType:!n?'AMBIENT':n.blank?'CONTROL':'ALGAE',channelId:channels(s,index).find(c=>c.source===h.selected)?.id??'—'} as const;
  if(hasFault(s,'sensor',String(index))) return {...at,co2:null,gasTemp:null,gasHumidity:null,stabilized:false,flags:['SENSOR_TIMEOUT'],validity:'INVALID'};
  const ideal=ambientCO2(s)-(n?signal(s,n):0);
  const flow=sampleFlowFor(s);
  const residual=Math.exp(-p.purge*flow/(60*.1));
  const carry=hasFault(s,'carry')?Math.max(residual,.28):residual;
  const prior=h.residual?.ideal??ideal;
  const offset=hasFault(s,'drift')?32+Math.min(75,(s.clock-s.calibratedAt)/1800):0;
  const live=Math.round(ideal+(prior-ideal)*carry+p.noise/Math.sqrt(2)*gaussian(s)+offset);
  const co2=hasFault(s,'stuck')&&h.residual?h.residual.observed:live;
  const flags:Flag[]=['CHAMBER_TRH'];
  if(p.purge<60*.1/Math.max(.001,flow)*3*.75) flags.push('PURGE_SHORT');
  if(hasFault(s,'carry')||(carry>.15&&Math.abs(prior-ideal)>8)) flags.push('CARRYOVER');
  const stabilized=p.stabilize>=(selected(s.parts,'co2').response??60)*.8;
  if(!stabilized) flags.push('UNSTABLE');
  if(co2<400||co2>5000) flags.push('OUT_OF_RANGE');
  if(offset>0||hasFault(s,'stuck')) flags.push('CALIBRATION_DRIFT');
  h.residual={ideal,observed:co2};
  return {...at,co2,gasTemp:round(n?(p.temp+p.waterTemp)/2:p.temp,1),gasHumidity:round(n?Math.min(95,p.humidity+25):p.humidity,1),
    stabilized,flags,validity:blocking(flags)?'INVALID':'VALID'};
}
export const lastAmbient = (s:Simulation,index=0) => s.sessions.find(x=>x.sourceType==='AMBIENT'&&x.hubId===hubId(index));
/** Outlet reading waiting for the ambient session that closes its reference pair. */
function pendingGas(s:Simulation,n:Node,session:Session):Gas {
  const idealIn=ambientCO2(s),idealDelta=signal(s,n);
  return {nodeId:n.id,hubId:session.hubId,time:session.time,id:session.id,batch:n.batch,idealIn,idealOut:idealIn-idealDelta,idealDelta,
    observedIn:null,observedOut:session.co2!,correctedIn:null,correctedOut:session.co2!,delta:null,
    idealRate:gasMass(flowFor(s,n),idealDelta,s.settings.temp,s.settings.pressure),reportedRate:null,efficiency:null,uncertainty:0,oxygen:null,
    flow:manualValue(s,n,'flow',session.time),flags:session.flags,cal:'CAL-'+String(s.calibration).padStart(2,'0'),quantified:false,
    reference:{before:lastAmbient(s,n.hub)?.id??null,after:null,driftPpm:null}};
}
function closeReference(s:Simulation,g:Gas,after:Session):Gas {
  const {referenceGapSeconds,ambientDriftPpm}=profileOf(s).monitoring;
  const usable=(x:Session|undefined)=>x?.validity==='VALID'&&x.co2!==null&&Math.abs(x.time-g.time)<=referenceGapSeconds?x:undefined;
  const a=usable(s.sessions.find(x=>x.id===g.reference?.before)),b=usable(after);
  const flags=[...g.flags];
  let inlet:number|null=null,drift:number|null=null;
  if(a&&b) {
    drift=b.co2!-a.co2!;
    inlet=round(a.co2!+drift*(g.time-a.time)/(b.time-a.time),1);
    if(Math.abs(drift)>ambientDriftPpm) flags.push('AMBIENT_UNSTABLE');
  } else flags.push('REFERENCE_MISSING');
  const delta=inlet===null?null:round(inlet-g.correctedOut,1);
  const uncertainty=2*Math.hypot(s.settings.noise,1/Math.sqrt(6),co2Tolerance(s,inlet??g.correctedOut)/Math.sqrt(3)*.25,Math.abs(drift??0)/Math.sqrt(12));
  if(delta!==null&&Math.abs(delta)<Math.max(s.settings.threshold,uncertainty)) flags.push('BELOW_QUANTIFICATION');
  const quantified=delta!==null&&flags.every(f=>f==='CHAMBER_TRH');
  return {...g,observedIn:inlet,correctedIn:inlet,delta,uncertainty,flags,quantified,
    // A mass rate needs a flow reading that was valid when the outlet gas was sampled.
    reportedRate:quantified&&g.flow!==null?gasMass(g.flow,delta,s.settings.temp,s.settings.pressure):null,
    efficiency:quantified?100*delta/inlet!:null,reference:{before:a?.id??null,after:b?.id??null,driftPpm:drift}};
}
function publish(s:Simulation,h:Hub,gas:Gas) {
  s.measurements[gas.nodeId]=gas;
  h.previous=gas;
  record(s,'measurement',gas.quantified?'QUANTIFIED':'NQ',gas.nodeId,gas.id);
}
function publishSession(s:Simulation,h:Hub,session:Session) {
  s.sessions.unshift(session);
  if(s.sessions.length>240) s.sessions.length=240;
  if(session.sourceType!=='AMBIENT') return;
  record(s,'measurement',session.validity==='VALID'?'AMBIENT':'AMBIENT_INVALID',undefined,session.id);
  if(h.pending) publish(s,h,closeReference(s,h.pending,session));
  h.pending=null;
}
export const manualOf = (s:Simulation,n:Node,kind:ManualKind) => s.manuals.filter(r=>r.nodeId===n.id&&r.batch===n.batch&&r.kind===kind);
export function manualValue(s:Simulation,n:Node,kind:ManualKind,at=s.clock) {
  const r=manualOf(s,n,kind).find(r=>r.at<=at);
  return r&&r.quality==='VALID'&&at-r.at<=profileOf(s).monitoring.manualHours*3600?r.value:null;
}
const manualRange:Record<ManualKind,readonly [number,number]>={ph:[0,14],flow:[0,10],od:[0,20]};
function addManual(s:Simulation,n:Node,kind:ManualKind,stage:ManualRecord['stage'],value?:number) {
  const simulated=kind==='ph'?round(n.ph,1):kind==='flow'?round(flowFor(s,n),2):round(density(n)*s.settings.odFactor,2);
  const reading=value??simulated,[min,max]=manualRange[kind];
  const id=record(s,'telemetry','MANUAL_'+kind.toUpperCase(),n.id);
  s.manuals.unshift({id,nodeId:n.id,batch:n.batch,kind,at:s.clock,value:reading,method:value===undefined?'SIMULATED_LAB_READING':'OPERATOR_ENTRY',stage,
    quality:reading>=min&&reading<=max?'VALID':'INVALID'});
  if(s.manuals.length>240) s.manuals.length=240;
}
export function recordManual(state:Simulation,id:string,kind:ManualKind,value?:number) {
  const n=state.nodes.find(n=>n.id===id);
  if(!n||supportOf(state,n,`manual_${kind}`)!=='MANUAL'||(value!==undefined&&!Number.isFinite(value))) return state;
  const s=structuredClone(state);
  addManual(s,s.nodes.find(n=>n.id===id)!,kind,'ROUTINE',value);
  evaluate(s);
  return s;
}

export function record(s:Simulation,kind:EventKind,code:string,nodeId?:string,related?:string) {
  const id='evt-'+String(++s.serial).padStart(5,'0');
  s.events.unshift({id,kind,at:s.clock,code,nodeId,related});
  if(s.events.length>280) s.events.length=280;
  return id;
}
function enter(s:Simulation,h:Hub,phase:Phase,seconds=5) {
  h.phase=phase;
  h.duration=Math.max(tickSeconds,Math.ceil(seconds/tickSeconds)*tickSeconds);
  h.remaining=h.duration;
  if (phase!=='IDLE') record(s,'phase',phase,h.selected??undefined);
}
function tickHub(s:Simulation,h:Hub,index:number) {
  if (hubDown(s,index)) {
    if(h.phase!=='ERROR') {h.selected=null;enter(s,h,'ERROR');}
    return;
  }
  h.remaining-=tickSeconds;
  if(h.remaining>0) return;
  const candidates=s.nodes.filter(n=>n.hub===index&&n.active);
  const n=s.nodes.find(x=>x.id===h.selected&&x.hub===index);
  const ambient=profileOf(s).sampling.ambientChannel;
  const work=candidates.length>0||ambient;
  switch(h.phase) {
    case 'IDLE':
      if ((!h.manual&&work)||h.queued) enter(s,h,'SELECT_NODE'); else h.remaining=5;
      break;
    case 'SELECT_NODE': {
      if(ambient) {
        // Each outlet session is bracketed by ambient sessions, so ambient goes first unless it was just sampled.
        const last=lastAmbient(s,index);
        if(h.lastSource!==AMBIENT_SOURCE||(!candidates.length&&!h.queued)||!last||s.clock-last.time>profileOf(s).monitoring.sessionSeconds) {
          h.selected=h.lastSource=AMBIENT_SOURCE;h.sessionStart=s.clock;
          enter(s,h,'SWITCH_VALVE',s.settings.valveInterval);break;
        }
      }
      const requested=h.queued && s.nodes.find(x=>x.id===h.queued&&x.hub===index);
      const next=requested||candidates[(h.cursor+1)%candidates.length];
      h.queued=null;
      if(!next) {h.selected=null;enter(s,h,'IDLE');break;}
      h.selected=h.lastSource=next.id;
      h.cursor=candidates.indexOf(next);
      h.sessionStart=s.clock;
      enter(s,h,'SWITCH_VALVE',s.settings.valveInterval);
      break;
    }
    case 'SWITCH_VALVE':
      if((!n&&h.selected!==AMBIENT_SOURCE)||(n?.id==='BN-001'&&hasFault(s,'valve',n.id))||sampleFlowFor(s)<=0) enter(s,h,'ERROR',10);
      else enter(s,h,'PURGE',s.settings.purge);
      break;
    case 'PURGE': enter(s,h,'STABILIZE',s.settings.stabilize);break;
    case 'STABILIZE': enter(s,h,'SAMPLE',s.settings.sample);break;
    case 'SAMPLE':
      if(ambient) h.session=sessionRead(s,h,index,n);
      if(hasFault(s,'sensor',String(index))) {
        if(h.session) publishSession(s,h,h.session);
        h.session=null;h.draft=null;
        record(s,'measurement','TIMEOUT',h.selected??undefined);
        enter(s,h,'ERROR',10);break;
      }
      h.draft=!n?null:h.session?pendingGas(s,n,h.session):gasRead(s,n,index);
      enter(s,h,'VALIDATE');break;
    case 'VALIDATE': enter(s,h,'PUBLISH');break;
    case 'PUBLISH':
      if(h.draft||h.session) h.lastCycle=s.clock-h.sessionStart;
      if(h.session) publishSession(s,h,{...h.session,samplingState:'PUBLISH'});
      if(h.draft) {if(ambient) h.pending=h.draft;else publish(s,h,h.draft);}
      h.draft=null;h.session=null;
      enter(s,h,'NEXT_NODE');break;
    case 'NEXT_NODE': case 'ERROR':
      h.selected=null;
      enter(s,h,(!h.manual&&work)||h.pending||(ambient&&h.queued)?'SELECT_NODE':'IDLE');break;
  }
}
function updateRoom(s:Simulation,dtHours:number) {
  const p=s.settings;
  const mass=s.nodes.reduce((sum,n)=>sum+gasMass(flowFor(s,n),signal(s,n),p.temp,p.pressure),0);
  const gramsPerPpm=gasMass(p.roomVolume*1000/60,1,p.temp,p.pressure);
  const rate=p.ventilation;
  const co2Source=p.occupants*1000/p.roomVolume-mass/Math.max(.01,gramsPerPpm);
  const inverse=cadrOverVolume(s);
  const approach=(state:number,k:number,drive:number)=> k>1e-8 ? state*Math.exp(-k*dtHours)+drive*(-Math.expm1(-k*dtHours))/k : state+drive*dtHours;
  s.roomCO2=clamp(approach(s.roomCO2,rate,rate*p.outsideCO2+co2Source),250,15000);
  s.roomPM=clamp(approach(s.roomPM,rate+inverse,rate*p.outsidePM+p.particles/p.roomVolume),0,1000);
}
function cadrOverVolume(s:Simulation) { return particleFilter(s).cadr/s.settings.roomVolume; }

export const metricCapability:Record<Metric,Capability>={
  co2:'ambient_co2',co2In:'ambient_co2',co2Out:'outlet_co2',delta:'outlet_co2',rate:'gas_flow_sensor',oxygen:'oxygen',pm25:'particulate',pm10:'particulate',
  waterTemp:'water_temperature',ph:'online_ph',flow:'gas_flow_sensor',light:'light_intensity',density:'culture_model',od:'culture_model',volume:'water_level_sensor',
  nutrients:'culture_model',filter:'particulate',power:'power_sensor',health:'culture_model',quality:'outlet_co2',maintenance:'culture_model',
  gasTemp:'gas_temperature',gasHumidity:'gas_humidity',
};
function snapshot(s:Simulation) {
  const pm=particleFilter(s);
  const nodes:Frame['nodes']={};
  for (const n of s.nodes) {
    const measured=s.measurements[n.id];
    const next=Math.min(...maintenance(s,n).flatMap(m=>m.hours===null?[]:[m.hours]));
    nodes[n.id]={
      co2:round(ambientCO2(s)),co2In:measured?.correctedIn??null,co2Out:measured?.correctedOut??null,
      delta:measured?.delta??null,rate:measured?.reportedRate??null,oxygen:measured?.oxygen??null,
      pm25:round(pm.outletPM25),pm10:round(s.settings.pm10*(1-pm.effectiveness)),waterTemp:s.settings.waterTemp,
      ph:round(n.ph),flow:round(flowFor(s,n)),light:Math.round(lightFor(s,n)),density:n.blank?null:round(density(n),3),
      od:n.blank?null:round(density(n)*s.settings.odFactor,3),volume:round(n.volume,3),nutrients:round(n.nutrients),
      filter:round(s.filterLoad),power:round(power(s,n)),health:biologyScore(s,n),
      quality:measured?Number(measured.quantified):null,maintenance:Number.isFinite(next)?round(next):null,
    };
    if(profileOf(s).sampling.ambientChannel) {
      const session=s.sessions.find(x=>x.sourceId===n.id);
      Object.assign(nodes[n.id],{co2:lastAmbient(s,n.hub)?.co2??null,gasTemp:session?.gasTemp??null,gasHumidity:session?.gasHumidity??null});
    }
    for(const key of Object.keys(nodes[n.id]) as Metric[]) if(!reports(s,n,metricCapability[key])) nodes[n.id][key]=null;
  }
  s.history.push({at:s.clock,nodes});
  if(s.history.length>480) s.history.shift();
}
function startNode(s:Simulation,i:number,blank:boolean):Node {
  const volume=s.settings.liquidVolume*s.settings.level/100;
  const n={id:nodeId(i),batch:blank?null:'B-'+i+'-01',hub:(i-1)%s.hubs.length,blank,active:true,
    mass:blank?0:s.settings.initialBiomass*volume,volume,nutrients:s.settings.nutrients,age:blank?0:s.settings.initialAge,
    ph:s.settings.ph,lastService:s.clock,cleanAt:s.clock,previousDensity:blank?0:s.settings.initialBiomass};
  return n;
}
/** The control keeps BN-003 in every layout, so adding a culture vessel never renames it. */
const CONTROL_INDEX=3;
function fitLayout(s:Simulation,wanted:number) {
  const [min,max]=profileOf(s).layout!.algae;
  const count=clamp(Math.round(Number(wanted)||min),min,max);
  const control=s.nodes.filter(n=>n.blank);
  const culture=s.nodes.filter(n=>!n.blank).slice(0,count);
  for(let i=1;culture.length<count;i++) if(!culture.some(n=>n.id===nodeId(i))) culture.push(startNode(s,i,false));
  s.nodes=[...culture.sort((a,b)=>a.id.localeCompare(b.id)),...control];
}
/** Drops readings, alerts and overrides owned by nodes that left the network. */
function forgetMissing(s:Simulation) {
  const known=new Set(s.nodes.map(n=>n.id));
  const gone=(id:string)=>id.startsWith('BN-')&&!known.has(id);
  for(const bag of [s.measurements,s.overrides] as Record<string,unknown>[]) for(const id of Object.keys(bag)) if(gone(id)) delete bag[id];
  for(const key of Object.keys(s.memory)) if(gone(key.split(':')[1])) delete s.memory[key];
  s.alerts=s.alerts.filter(a=>!gone(a.nodeId));
  s.sessions=s.sessions.filter(x=>!gone(x.sourceId));
  s.manuals=s.manuals.filter(r=>!gone(r.nodeId));
  for(const h of s.hubs) {
    if(h.pending&&gone(h.pending.nodeId)) h.pending=null;
    if(h.previous&&gone(h.previous.nodeId)) h.previous=null;
    if(h.queued&&gone(h.queued)) h.queued=null;
  }
}
export function initialize(scenario:Scenario,parts:Selection={...installed},hardwareProfile:ProfileId='standard',algae?:number):Simulation {
  const profile=hardwareProfiles[hardwareProfile];
  const layout=profile.layout;
  const settings={...defaults};
  for(const key of keys) settings[key]=limit(key,scenario.settings[key]??defaults[key]);
  const s:Simulation={hardwareProfile,sessions:[],manuals:[],scenario,settings,parts:{...(profile.selection??parts)},faults:[...scenario.faults],nodes:[],
    hubs:Array.from({length:layout?.hubs??Math.min(scenario.hubs,scenario.count)},()=>({...EMPTY_HUB})),
    clock:0,rng:scenario.seed,serial:0,nextNode:scenario.count+1,pmEnabled:scenario.pmEnabled&&profile.parts.pm.length>0,room:scenario.room,
    roomCO2:settings.co2,roomPM:settings.pm25,filterLoad:settings.load,filterAge:settings.filterAge,
    calibration:1,calibratedAt:0,measurements:{},events:[],history:[],alerts:[],memory:{},removedFaults:{},overrides:{}};
  if(layout) {
    s.nodes=[startNode(s,1,false),startNode(s,CONTROL_INDEX,true)];
    fitLayout(s,algae??layout.algae[0]);
  } else s.nodes=Array.from({length:scenario.count},(_,i)=>startNode(s,i+1,i===2));
  record(s,'scenario',scenario.id);
  if(layout) s.nodes.forEach(n=>addManual(s,n,'ph','INITIAL'));
  s.hubs.forEach((h,i)=>tickHub(s,h,i));
  evaluate(s);
  snapshot(s);
  return s;
}
export function advance(state:Simulation,seconds:number):Simulation {
  const steps=Math.floor(clamp(Number.isFinite(seconds)?seconds:0,0,7*DAY)/tickSeconds);
  if(!steps) return state;
  const s=structuredClone({...state,history:[],events:[]}) as Simulation;
  s.history=[...state.history];
  s.events=[...state.events];
  for(let i=0;i<steps;i++) {
    s.clock+=tickSeconds;
    s.hubs.forEach((h,j)=>tickHub(s,h,j));
    if(s.clock%300===0) {
      grow(s,300/DAY);
      if(s.room) updateRoom(s,300/3600);
      if(s.pmEnabled) {
        s.filterAge+=300/DAY;
        s.filterLoad=clamp(s.filterLoad+particleFilter(s).cadr*ambientPM(s)*300/2e8,0,100);
      }
    }
    if(s.clock%60===0) evaluate(s);
    if(s.clock%900===0) snapshot(s);
  }
  return s;
}
export function parameter(state:Simulation,key:Parameter,value:number) {
  const s=structuredClone(state);s.settings[key]=limit(key,value);
  if(key==='load') s.filterLoad=s.settings.load;
  if(key==='filterAge') s.filterAge=s.settings.filterAge;
  if(key==='co2') s.roomCO2=s.settings.co2;
  if(key==='pm25') s.roomPM=s.settings.pm25;
  if(key==='ph') s.nodes.forEach(n=>{n.ph=s.settings.ph;});
  // A manual flow reading describes the old operating point once the airflow settings change.
  if(['flow','pumpPower','resistance','imbalance'].includes(key)) s.manuals=s.manuals.filter(r=>r.kind!=='flow');
  evaluate(s);
  return s;
}
export function canRemove(s:Simulation,id:string) {
  const node=s.nodes.find(n=>n.id===id);
  const layout=profileOf(s).layout;
  return !!node&&(layout?!node.blank&&s.nodes.length-1>layout.algae[0]:s.nodes.length>1);
}
export function topology(state:Simulation,kind:'count'|'hubs'|'assign'|'toggle'|'remove',value:number|string,hub=0) {
  const s=structuredClone(state);
  const {layout,maxHubs}=profileOf(s);
  if(kind==='count'&&layout) {
    const before=new Set(s.nodes.map(n=>n.id));
    fitLayout(s,(Number(value)||0)-1);
    s.nodes.filter(n=>!before.has(n.id)).forEach(n=>addManual(s,n,'ph','INITIAL'));
  } else if(kind==='count') {
    const count=clamp(Math.round(Number(value)||1),1,100);
    while(s.nodes.length<count) s.nodes.push(startNode(s,s.nextNode++,s.nodes.length===2&&!s.nodes.some(n=>n.blank)));
    s.nodes.length=count;
  }
  if(kind==='remove'&&canRemove(s,String(value))) s.nodes=s.nodes.filter(n=>n.id!==value);
  if(kind==='hubs') {
    const count=clamp(Math.round(Number(value)||1),1,Math.min(maxHubs,s.nodes.length));
    while(s.hubs.length<count) s.hubs.push({...EMPTY_HUB});
    s.hubs.length=count;
    s.nodes.forEach((n,i)=>{n.hub=i%count;});
  }
  const n=s.nodes.find(x=>x.id===value);
  if(kind==='assign'&&n) n.hub=clamp(Math.round(hub||0),0,s.hubs.length-1);
  if(kind==='toggle'&&n) n.active=!n.active;
  forgetMissing(s);
  for(const [i,h] of s.hubs.entries()) {
    if(h.selected&&h.selected!==AMBIENT_SOURCE&&!s.nodes.some(n=>n.id===h.selected&&n.hub===i)) Object.assign(h,EMPTY_HUB,{manual:h.manual,residual:h.residual});
  }
  record(s,'configuration','TOPOLOGY',n?.id);
  return s;
}
export function manual(state:Simulation,hub:number,request?:string) {
  const s=structuredClone(state);const h=s.hubs[hub];
  if(!h) return state;
  if(!request) {h.manual=!h.manual;return s;}
  const n=s.nodes.find(n=>n.id===request&&n.hub===hub);
  if(!n) return state;
  h.queued=n.id;
  if(h.phase==='IDLE') enter(s,h,'SELECT_NODE');
  record(s,'command','MEASURE_REQUEST',n.id);
  return s;
}
export function replacePart(state:Simulation,slot:Slot,id:string) {
  if(profileOf(state).selection||!supportedChoice(slot,id)) return state;
  const s=structuredClone(state);
  s.parts[slot]=id;
  if(slot==='vessel') s.settings.liquidVolume=id==='vessel-10'?8:5;
  if(slot==='co2') {
    s.measurements={}; s.calibration++;s.calibratedAt=s.clock;
    for(const h of s.hubs) {h.draft=null;h.previous=null;}
  }
  if(slot==='filter') {s.filterLoad=0;s.filterAge=0;}
  record(s,'configuration','REPLACE_'+slot.toUpperCase(),undefined,id);
  return s;
}
export function service(state:Simulation,id:string,action:Action,percent=25) {
  const s=structuredClone(state);
  const n=s.nodes.find(n=>n.id===id);
  if(!n||!Number.isFinite(percent)) return state;
  const f=clamp(percent,1,100)/100;
  if(action==='water') n.volume=Math.min(s.settings.liquidVolume,n.volume+s.settings.liquidVolume*f);
  if(action==='medium') {n.mass*=1-f;n.nutrients=n.nutrients*(1-f)+100*f;n.ph=n.ph*(1-f)+s.settings.ph*f;}
  if(action==='harvest') n.mass*=1-f;
  if(action==='batch'||action==='replace') {
    n.batch=n.blank?null:'B-'+n.id.slice(3)+'-'+(s.serial+1);
    n.age=0;n.mass=n.blank?0:s.settings.initialBiomass*s.settings.liquidVolume;
    n.volume=s.settings.liquidVolume;n.nutrients=s.settings.nutrients;n.ph=s.settings.ph;n.previousDensity=density(n);
    delete s.measurements[n.id];
    for(const h of s.hubs) if(h.pending?.nodeId===n.id) h.pending=null;
    s.manuals=s.manuals.filter(r=>r.nodeId!==n.id);
    // Nothing measures the old culture any more, so its alerts could never recover.
    for(const a of s.alerts) if(!a.recovered&&a.nodeId===n.id&&a.rule.startsWith('BIO')) closeAlert(s,a,a.rule);
    if(profileOf(s).layout) addManual(s,n,'ph','INITIAL');
  }
  if(action==='clean') {n.cleanAt=s.clock;s.removedFaults.leak=[...(s.removedFaults.leak??[]),id];}
  if(action==='filter') {s.filterLoad=0;s.filterAge=0;s.faults=s.faults.filter(x=>x!=='blocked');}
  if(action==='calibrate') {s.calibration++;s.calibratedAt=s.clock;s.faults=s.faults.filter(x=>x!=='drift'&&x!=='stuck');}
  if(action==='repair'||action==='hardware') {
    for(const fault of (action==='repair'?['pump']:['pump','led','valve','offline']) as Fault[])
      s.removedFaults[fault]=[...(s.removedFaults[fault]??[]),id];
  }
  if(action==='repair'||action==='hardware'||action==='clean') s.manuals=s.manuals.filter(r=>r.nodeId!==n.id||r.kind!=='flow');
  if(action==='hardware') s.faults=s.faults.filter(x=>x!=='sensor');
  n.lastService=s.clock;
  record(s,'maintenance',action.toUpperCase(),id);
  evaluate(s);
  return s;
}
export function activeAlerts(s:Simulation) { return s.alerts.filter(a=>!a.recovered); }
/** Ends an alert and forgets its rule state, so the rule starts again after the usual rest if the cause is still there. */
function closeAlert(s:Simulation,alert:Alert,code:string) {
  const key=alert.rule+':'+alert.nodeId;
  alert.recovered=true;
  if(s.memory[key]?.active===alert.id) s.memory[key]={since:-1,until:s.clock+120};
  record(s,'recovery',code,alert.nodeId,alert.id);
}
export function setAlert(state:Simulation,id:string,resolved:boolean) {
  const s=structuredClone(state);const alert=s.alerts.find(a=>a.id===id);
  if(!alert) return state;
  alert.acknowledged=true;
  if(resolved&&!alert.recovered) closeAlert(s,alert,'OPERATOR_RESOLVE');
  return s;
}
export function summary(s:Simulation) {
  const samples=Object.values(s.measurements);
  const valid=samples.filter(m=>m.quantified);
  const rates=valid.flatMap(m=>m.reportedRate===null?[]:[m.reportedRate]);
  const count=s.nodes.filter(n=>n.active).length;
  return {count,samples,valid,average:rates.length?rates.reduce((sum,x)=>sum+x,0)/rates.length:null,
    coverage:s.nodes.length?valid.length/s.nodes.length:0,watt:power(s)};
}
