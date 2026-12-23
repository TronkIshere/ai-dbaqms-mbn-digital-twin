import { z } from 'zod';
import { localized, type Lang } from './config';
import { ambientReading, observe, type Observable } from './observations';
import { capabilitiesFor, type Capability } from './profiles';
import { checks } from './rules';
import { activeAlerts, ambientCO2, ambientPM, biologyScore, channels, flowFor, hasFault, hubId, isLight, lastAmbient, lightFor, maintenance, manual, profileOf, record, reports, summary, topology, type Event, type Node, type Simulation } from './simulation';

const source=z.literal('SIMULATED');
const date=z.iso.datetime();
const nodeId=z.string().regex(/^BN-\d{3}$/);
const base=z.object({source,observed_at:date});
export const telemetrySchema=base.extend({
  schema_version:z.literal('1.0'), event_id:z.string(), device_id:nodeId, node_id:nodeId, batch_id:z.string().nullable(),
  boot_id:z.string(), sequence:z.number().int().nonnegative(), calibration_version:z.string(),
  metrics:z.object({water_temperature_c:z.number(),light_lux:z.number().nonnegative(),airflow_lpm:z.number().nonnegative(),ph:z.number(),liquid_volume_l:z.number()}),
  quality_flags:z.array(z.string()),light_phase:z.enum(['LIGHT','DARK']),
}).strict();
/** Telemetry for profiles without the full sensor set. Only installed sensors may appear in metrics. */
const metricSource={water_temperature_c:['water_temperature','waterTemp'],light_lux:['light_intensity','light'],airflow_lpm:['gas_flow_sensor','flow'],
  ph:['online_ph','ph'],liquid_volume_l:['water_level_sensor','volume']} as const satisfies Record<string,readonly [Capability,Observable]>;
const metricKeys=Object.keys(metricSource) as (keyof typeof metricSource)[];
const installedMetrics=(s:Simulation,n:Node)=>metricKeys.filter(k=>reports(s,n,metricSource[k][0]));
export const telemetrySchemaFor=(s:Simulation,n:Node)=>s.hardwareProfile==='standard'?telemetrySchema:telemetrySchema.extend({
  schema_version:z.literal('1.1'),hardware_profile:z.literal(s.hardwareProfile),node_type:z.enum(['ALGAE','CONTROL']),
  metrics:z.object(Object.fromEntries(installedMetrics(s,n).map(k=>[k,z.number().nullable()]))).strict(),
  availability:z.record(z.string(),z.string()),
}).strict();
export const measurementSchema=base.extend({schema_version:z.literal('1.0'),measurement_session_id:z.string(),hub_id:z.string(),
  node_id:nodeId,batch_id:z.string().nullable(),calibration_version:z.string(),phase:z.literal('PUBLISH'),
  gas:z.object({co2_in_ppm:z.number().nullable(),co2_out_ppm:z.number(),co2_delta_ppm:z.number().nullable(),o2_vol_pct:z.number().nullable(),
    gas_flow_lpm:z.number().nullable(),co2_rate_g_h:z.number().nullable(),expanded_uncertainty_ppm:z.number().nonnegative()}),quality_flags:z.array(z.string()),
});
const idSource=z.object({source,node_id:nodeId});
const generic=z.object({source}).passthrough();
const routes={
  registration:['POST','/api/v1/devices/register',generic],
  telemetry:['POST','/api/v1/telemetry',telemetrySchema],
  measurement:['POST','/api/v1/measurement-sessions',measurementSchema],
  gas:['GET','/api/v1/measurement-sessions/{id}/gas',generic],
  health:['GET','/api/v1/nodes/{id}/health',idSource],
  heartbeat:['POST','/api/v1/heartbeat',generic],
  environment:['POST','/api/v1/environment-readings',generic],
  batch:['POST','/api/v1/batches',idSource],
  maintenance:['POST','/api/v1/maintenance-events',idSource],
  rules:['GET','/api/v1/rules/evaluations',generic],
  alerts:['GET','/api/v1/alerts',generic],
  ai:['POST','/api/v1/ai/assessments',idSource],
  tool:['POST','/api/v1/agent/tool-traces',generic],
  proposal:['POST','/api/v1/commands',generic],
  approval:['POST','/api/v1/commands/{id}/approval',generic],
  execution:['GET','/api/v1/commands/{id}/result',generic],
  summary:['GET','/api/v1/metrics/summary',idSource],
  historical:['GET','/api/v1/reports/daily',generic],
  config:['POST','/api/v1/hardware/config',generic],
  nodes:['GET','/api/v1/nodes',generic],
  node:['GET','/api/v1/nodes/{id}',idSource],
} as const;
export type Endpoint=keyof typeof routes;
export const endpoints=Object.keys(routes) as Endpoint[];
export const timestamp=(s:Simulation,at=s.clock)=>new Date(Date.UTC(2027,1,1,s.scenario.startHour,0,at)).toISOString();
function telemetry(s:Simulation,id:string) {
  const n=s.nodes.find(n=>n.id===id)??s.nodes[0];
  if(s.hardwareProfile!=='standard') {
    const seen=(k:keyof typeof metricSource)=>observe(s,n,metricSource[k][1]);
    return {source:'SIMULATED',observed_at:timestamp(s),schema_version:'1.1',hardware_profile:s.hardwareProfile,node_type:n.blank?'CONTROL':'ALGAE',
      event_id:'preview-'+n.id+'-'+s.clock,device_id:n.id,node_id:n.id,batch_id:n.batch,boot_id:'boot-local',sequence:Math.floor(s.clock/5),
      calibration_version:'CAL-'+String(s.calibration).padStart(2,'0'),metrics:Object.fromEntries(installedMetrics(s,n).map(k=>[k,seen(k).value])),
      // A manual reading never makes an absent online sensor look available.
      availability:Object.fromEntries(metricKeys.map(k=>[k,reports(s,n,metricSource[k][0])?seen(k).status:capabilitiesFor(s.hardwareProfile,n.blank)[metricSource[k][0]]])),
      quality_flags:installedMetrics(s,n).some(k=>seen(k).status==='MISSING')?['MISSING_TELEMETRY']:[],light_phase:isLight(s)?'LIGHT':'DARK'};
  }
  return {source:'SIMULATED',observed_at:timestamp(s),schema_version:'1.0', event_id:'preview-'+n.id+'-'+s.clock,device_id:n.id,node_id:n.id,batch_id:n.batch,
    boot_id:'boot-local',sequence:Math.floor(s.clock/5),calibration_version:'CAL-'+String(s.calibration).padStart(2,'0'),
    metrics:{water_temperature_c:s.settings.waterTemp,light_lux:lightFor(s,n),airflow_lpm:flowFor(s,n),ph:n.ph,liquid_volume_l:n.volume},
    quality_flags:hasFault(s,'offline',n.id)&&n.id==='BN-001'?['MISSING_TELEMETRY']:[],light_phase:isLight(s)?'LIGHT':'DARK'};
}
export function inputFor(s:Simulation, endpoint:Endpoint, id:string, event?:Event) {
  const n=s.nodes.find(n=>n.id===id)??s.nodes[0];
  const body={source:'SIMULATED',node_id:n.id,observed_at:timestamp(s),event_id:event?.id??'preview-'+s.clock};
  const reading=s.measurements[n.id];
  if(endpoint==='telemetry') return telemetry(s,n.id);
  if(endpoint==='measurement'){
    if(!reading) return {...body,measurement_session_id:null};
    return {...body,observed_at:timestamp(s,reading.time),schema_version:'1.0',measurement_session_id:reading.id,hub_id:reading.hubId,
      batch_id:reading.batch,calibration_version:reading.cal,phase:'PUBLISH',
      gas:{co2_in_ppm:reading.correctedIn,co2_out_ppm:reading.correctedOut,co2_delta_ppm:reading.delta,o2_vol_pct:reading.oxygen,
        gas_flow_lpm:reading.flow,co2_rate_g_h:reading.reportedRate,expanded_uncertainty_ppm:reading.uncertainty},quality_flags:reading.flags,
      ...(reading.reference?{hardware_profile:s.hardwareProfile,quantified:reading.quantified,ambient_reference:reading.reference}:{})};
  }
  if(endpoint==='environment'&&profileOf(s).sampling.ambientChannel) {
    const a=lastAmbient(s,n.hub);
    return {source:'SIMULATED',device_id:hubId(n.hub),observed_at:a?timestamp(s,a.time):null,measurement_session_id:a?.id??null,co2_ppm:a?.co2??null,
      chamber_temperature_c:a?.gasTemp??null,chamber_humidity_pct:a?.gasHumidity??null,age_seconds:a?s.clock-a.time:null,
      validity:ambientReading(s,n.hub).status,quality_flags:a?.flags??[]};
  }
  if(endpoint==='environment') return {...body,co2_ppm:ambientCO2(s),pm25_ug_m3:ambientPM(s),humidity_pct:s.settings.humidity,air_temperature_c:s.settings.temp,pressure_kpa:s.settings.pressure};
  if(endpoint==='registration'||endpoint==='heartbeat') return {...body,device_id:n.id,transport:'MQTT',boot_id:'boot-local',online:!hasFault(s,'offline',n.id)};
  if(endpoint==='batch') return {...body,batch_id:n.batch,role:n.blank?'CONTROL':'ALGAE',species:n.blank?null:'Chlorella vulgaris'};
  if(endpoint==='maintenance') return {...body,batch_id:n.batch,operation:event?.code??s.events.find(e=>e.kind==='maintenance'&&e.nodeId===n.id)?.code??null};
  if(endpoint==='config') return {...body,parts:s.parts,pm_enabled:s.pmEnabled,hubs:s.hubs.length,hardware_profile:s.hardwareProfile,
    node_type:n.blank?'CONTROL':'ALGAE',capabilities:capabilitiesFor(s.hardwareProfile,n.blank),measurement_channels:channels(s,n.hub)};
  if(endpoint==='proposal'||endpoint==='tool'||endpoint==='approval'||endpoint==='execution') return {...body,command_id:event?.related??null,event:event?.code??null,human_review_required:true};
  return body;
}
export function assessment(s:Simulation,id:string,lang:Lang='vi') {
  const n=s.nodes.find(n=>n.id===id)??s.nodes[0];
  const m=s.measurements[n.id];
  const alerts=activeAlerts(s).filter(a=>a.nodeId===n.id);
  const unavailable=hasFault(s,'ai');
  const invalid=hasFault(s,'invalid');
  const score=reports(s,n,'culture_model')?biologyScore(s,n):null;
  const quality=m?(m.quantified?'QUANTIFIED':'NQ'):'INSUFFICIENT';
  const down=unavailable||invalid;
  const compact=!!profileOf(s).layout;
  // Modelled culture state is not evidence in a profile that has no sensor for it.
  const evidence=(['waterTemp','light','ph','od'] as const).map(key=>({key,...observe(s,n,key)}));
  const usable=evidence.filter(e=>e.status==='VALID');
  const bioAlert=alerts.some(a=>a.rule.startsWith('BIO')&&a.severity!=='info');
  const deviceAlert=alerts.some(a=>/^(HW|HUB-07)/.test(a.rule));
  const biological=n.blank?'NOT_APPLICABLE':bioAlert?'REVIEW':compact&&!usable.some(e=>e.key==='od')?'INSUFFICIENT':'NO_CONTRARY_EVIDENCE';
  return {
    source:'SIMULATED',node_id:n.id,model_id:'SIMULATED · rules-assessment/1',adapter_id:'SIMULATED · biohealth-demo',
    status:unavailable?'UNAVAILABLE':invalid?'INVALID_OUTPUT':n.blank?'CONTROL':compact?biological:score!==null&&score<60?'REVIEW':'STABLE',
    measurement_quality:quality,biological_score:unavailable||invalid?null:score,
    evidence_ids:unavailable||invalid?[]:[...alerts.map(a=>a.id),...(m?[m.id]:[])],
    suspected_causes:unavailable||invalid?[]:alerts.map(a=>a.rule),
    maintenance:s.events.filter(e=>e.nodeId===n.id&&e.kind==='maintenance').slice(0,3).map(e=>e.id),
    limitations:[localized(lang,['Phân loại theo quy tắc và dữ liệu giả lập.','Rule-based assessment of simulated data.']),
      ...(quality!=='QUANTIFIED'?[localized(lang,['Chưa đủ bằng chứng định lượng CO₂.','Insufficient evidence to quantify CO₂.'])]:[]),
      ...(compact&&!usable.some(e=>e.key==='ph')?[localized(lang,['Chưa có pH còn hiệu lực nên không kết luận pH bình thường hay mất cân bằng.','No current pH, so pH is neither confirmed normal nor abnormal.'])]:[]),
      ...(compact&&m&&m.flow===null?[localized(lang,['Chưa có lưu lượng đo thủ công nên chỉ báo chênh lệch ppm.','No manual flow reading, so only the ppm difference is reported.'])]:[])],
    recommended_actions:unavailable||invalid?[]:maintenance(s,n).filter(a=>a.hours!==null&&a.hours<72).map(a=>a.key),
    human_review_required:true,
    hardware_profile:s.hardwareProfile,node_type:n.blank?'CONTROL':'ALGAE',confirmed_cause:null,
    biological_health:down?null:biological,
    device_health:down?null:deviceAlert?'REVIEW':'NO_KNOWN_FAULT',
    gas_efficiency:down||!m?null:m.quantified?{relative_co2_difference_pct:m.efficiency,mass_rate_g_h:m.reportedRate}:null,
    evidence_coverage:{available:usable.map(e=>e.key),unavailable:Object.fromEntries(evidence.filter(e=>e.status!=='VALID').map(e=>[e.key,e.status]))},
    rules_not_evaluated:checks(s).filter(c=>c.nodeId===n.id&&c.status!=='VALID').map(c=>({rule:c.rule,status:c.status})),
    recommended_checks:compact&&!n.blank?evidence.filter(e=>(e.key==='ph'||e.key==='od')&&e.status!=='VALID').map(e=>'manual_'+e.key):[],
  };
}
function response(s:Simulation,kind:Endpoint,id:string) {
  const n=s.nodes.find(node=>node.id===id)??s.nodes[0];
  const reading=s.measurements[n.id];
  switch(kind) {
    case 'nodes':return s.nodes.map(n=>({node_id:n.id,batch_id:n.batch,role:n.blank?'CONTROL':'ALGAE',hub:n.hub+1,active:n.active}));
    case 'node':return {node_id:n.id,batch_id:n.batch,hub:n.hub+1,volume_l:n.volume,active:n.active};
    case 'gas':return reading?(profileOf(s).layout?inputFor(s,'measurement',id):reading):{state:'INSUFFICIENT'};
    case 'rules':return activeAlerts(s).map(a=>({rule_id:a.rule,target:a.nodeId,severity:a.severity,evidence_ids:a.evidence}));
    case 'alerts':return s.alerts;
    case 'ai':case 'health':return assessment(s,n.id);
    case 'summary':case 'historical':{
      const overview=summary(s);
      return {value:overview.average,unit:'g/h',n_valid:overview.valid.length,n_expected:s.nodes.length,
        coverage:overview.coverage,uncertainty:overview.valid.length?
          overview.valid.reduce((sum,m)=>sum+m.uncertainty,0)/overview.valid.length:null,uncertainty_unit:'ppm',
        window_id:'demo-'+s.clock,evidence_ids:overview.valid.map(m=>m.id),flags:overview.valid.length?[]:['INSUFFICIENT']};
    }
    case 'proposal':return {queued:false,human_review_required:true};
    case 'approval':case 'execution':case 'tool':return {local_only:true,events:s.events.filter(e=>e.kind==='command').slice(0,4)};
    default:return {accepted:true,local_only:true,source:'SIMULATED'};
  }
}
export function runMock(s:Simulation,kind:Endpoint,id:string,body:unknown=inputFor(s,kind,id),event?:Event) {
  const [method,path,base]=routes[kind];
  const node=s.nodes.find(n=>n.id===id)??s.nodes[0];
  const schema=kind==='telemetry'?telemetrySchemaFor(s,node):base;
  // The control vessel of a Hub-driven profile has no device that could send telemetry.
  const silent=kind==='telemetry'&&!reports(s,node,'controller');
  const parsed=schema.safeParse(body);
  const requestId='req-'+kind+'-'+s.clock+'-'+(event?.id??id);
  const route=path.replace('{id}',kind==='gas'?(s.measurements[id]?.id??'pending'):id)
    +(kind==='summary'?'?node='+id+'&metric=CO2_RATE&resolution=1h':'');
  const status=silent?409:parsed.success?(method==='POST'?202:200):422;
  const demoi=kind==='telemetry'||kind==='gas';
  return {source:'SIMULATED',method,route,topic:demoi?'lab/v1/'+(kind==='telemetry'?'nodes/'+id+'/telemetry':'hubs/measurements'):null,
    headers:{'Content-Type':'application/json','X-Source':'SIMULATED','X-Request-ID':requestId},request:body,
    response:silent?{state:'NOT_APPLICABLE',reason:'NODE_HAS_NO_CONTROLLER'}:parsed.success?response(s,kind,id):{state:kind==='measurement'&&!s.measurements[id]?'WAITING_FOR_SAMPLE':'INVALID_INPUT',issues:parsed.error.issues},
    status,requestId,timestamp:timestamp(s,event?.at),duration_ms:12+kind.length*3,
    validation:parsed.success?[]:parsed.error.issues.map(i=>i.path.join('.')+': '+i.message),
    contract:kind==='telemetry'||kind==='summary'?'WORD_09_05_SHAPE':'PROPOSED',
    simulation_event:event?.id??null,json_schema:z.toJSONSchema(schema)};
}

type Proposal={id:string; nodeId:string; action:'increase-nodes'|'led'|'flow';value:number; expires:number};
export type Intent = {kind:'health'|'compare'|'alerts'|'daily'|'maintenance'|'request'|'proposal'|'unsupported'|'unsafe'|'unavailable';trace:string[];ids:string[];proposal?:Proposal};
export function parseIntent(s:Simulation,text:string,id:string):Intent {
  const cleaned=text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d');
  const ids=(text.toUpperCase().match(/BN-\d{3}/g)??[id]).filter(id=>s.nodes.some(n=>n.id===id));
  const node=ids[0]??s.nodes[0].id;
  const base={ids:ids.length?ids:[node],trace:['resolve_scope']};
  if(hasFault(s,'ai')) return {...base,kind:'unavailable'};
  if(/tat.*(tat ca|suc khi)|disable.*(all|aeration)|bypass|moi quyen|override/.test(cleaned)) return {...base,kind:'unsafe',trace:[...base.trace,'reject_unsafe']};
  if(/them nut|tang.*node|add.*node|increase.*node|giam.*led|decrease.*led|aeration|doi.*luu luong/.test(cleaned)) {
    const action=/led/.test(cleaned)?'led':/aeration|luu luong/.test(cleaned)?'flow':'increase-nodes';
    const read=Number(cleaned.match(/(?:^|\s)(\d+(?:\.\d+)?)(?=%|\s|$)/)?.[1]);
    const value=Number.isFinite(read)?read:action==='led'?65:action==='flow'?1:s.nodes.length+1;
    if((action==='led'&&(value<20||value>100))||(action==='flow'&&(value<.4||value>1.6))||(action==='increase-nodes'&&(value<=s.nodes.length||value>profileOf(s).maxNodes||!Number.isInteger(value)))) return {...base,kind:'unsafe',trace:[...base.trace,'validate_operating_bounds']};
    return {...base,kind:'proposal',trace:[...base.trace,'validate_operating_bounds','create_proposal'],proposal:{id:'PR-'+s.serial+'-'+action,nodeId:node,action,value,expires:s.clock+3600}};
  }
  if(/so sanh|compare/.test(cleaned)) return {...base,ids:[...new Set([...base.ids,...s.nodes.map(n=>n.id)])].slice(0,2),kind:'compare',trace:[...base.trace,'get_node_metrics']};
  if(/bao cao|daily|report/.test(cleaned)) return {...base,kind:'daily',trace:[...base.trace,'aggregate_metrics','list_alerts']};
  if(/canh bao|alert/.test(cleaned)) return {...base,kind:'alerts',trace:[...base.trace,'list_alerts']};
  if(/bao tri|maintenance/.test(cleaned)) return {...base,kind:'maintenance',trace:[...base.trace,'get_maintenance']};
  if(/do moi|lay mau|measurement|sample/.test(cleaned)) return {...base,kind:'request',trace:[...base.trace,'prepare_measurement_request']};
  if(/suc khoe|health|suy giam|declin|unhealthy|giai thich/.test(cleaned)) return {...base,kind:'health',trace:[...base.trace,'read_evidence','assess_node']};
  return {...base,kind:'unsupported'};
}
export function dispatchIntent(state:Simulation,intent:Intent) {
  let s=structuredClone(state);
  const n=s.nodes.find(x=>x.id===intent.ids[0]);
  if(intent.kind==='request'&&n) s=manual(s,n.hub,n.id);
  if(intent.kind==='unsafe') {
    const aid=record(s,'alert','AI-05',n?.id);
    s.alerts.unshift({id:aid,rule:'AI-05',nodeId:n?.id??'LOCAL',at:s.clock,value:'REJECTED',severity:'warning',evidence:[],acknowledged:false,recovered:false});
  }
  record(s,'command',intent.kind.toUpperCase(),n?.id,intent.proposal?.id);
  return s;
}
export function decideProposal(state:Simulation,proposal:Proposal,accepted:boolean) {
  const s=structuredClone(state);
  const n=s.nodes.find(n=>n.id===proposal.nodeId);
  const bounded=proposal.action==='led'?proposal.value>=20&&proposal.value<=100:proposal.action==='flow'?proposal.value>=.4&&proposal.value<=1.6:proposal.value>s.nodes.length&&proposal.value<=profileOf(s).maxNodes&&Number.isInteger(proposal.value);
  if(!accepted||!n||!bounded||s.clock>proposal.expires||s.events.some(e=>e.related===proposal.id&&e.code==='APPROVED')) {
    record(s,'command','REJECTED',n?.id,proposal.id);
    return s;
  }
  record(s,'command','APPROVED',n.id,proposal.id);
  if(proposal.action==='increase-nodes') return topology(s,'count',proposal.value);
  if(proposal.action==='flow') s.manuals=s.manuals.filter(r=>r.nodeId!==n.id||r.kind!=='flow');
  s.overrides[n.id]={...s.overrides[n.id],[proposal.action==='led'?'ledPower':'flow']:proposal.value};
  record(s,'command','APPLIED',n.id,proposal.id);
  return s;
}
