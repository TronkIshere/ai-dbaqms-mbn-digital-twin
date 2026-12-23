import { describe, expect, it } from 'vitest';
import { scenarios, type Fault } from './config';
import { assessment, decideProposal, inputFor, parseIntent, runMock } from './contracts';
import { observe } from './observations';
import { hardwareProfiles, profileCost } from './profiles';
import { checks } from './rules';
import { advance, AMBIENT_SOURCE, channels, channelState, flowFor, initialize, lightFor, manual, maintenance, parameter, primaryExhaust, recordManual, replacePart, service, tickSeconds, topology, type Simulation } from './simulation';

const normal=scenarios[0];
const cost=(algae=1,faults:Fault[]=[],settings={})=>initialize({...normal,faults,settings},undefined,'costOptimized',algae);
const rule=(s:Simulation,id:string,node='BN-001')=>checks(s).find(c=>c.rule===id&&c.nodeId===node)!;
const minutes=(s:Simulation,m:number)=>advance(s,m*60);

describe('cost-optimized layout',()=>{
  it('starts with one culture and one control, expands to two, and keeps the control identity',()=>{
    const one=cost();
    expect(one.nodes.map(n=>[n.id,n.blank])).toEqual([['BN-001',false],['BN-003',true]]);
    const two=topology(one,'count',3);
    expect(two.nodes.map(n=>n.id)).toEqual(['BN-001','BN-002','BN-003']);
    expect(topology(two,'count',50).nodes).toHaveLength(3);
    expect(topology(one,'hubs',4).hubs).toHaveLength(1);
    expect(topology(two,'remove','BN-003').nodes).toHaveLength(3);
    expect(topology(one,'remove','BN-001').nodes).toHaveLength(2);
    const swapped=topology(topology(two,'remove','BN-001'),'count',3);
    expect(swapped.nodes.map(n=>n.id)).toEqual(['BN-001','BN-002','BN-003']);
  });
  it('derives selector valves from the channel count and matches the published estimate',()=>{
    expect(channels(cost(1),0).map(c=>c.source)).toEqual([AMBIENT_SOURCE,'BN-001','BN-003']);
    expect(channels(cost(2),0)).toHaveLength(4);
    expect(channels(initialize(normal),0)).toHaveLength(3);
    const quantity=(algae:number,part:string)=>profileCost(algae).rows.filter(r=>r.group==='Hub'&&r.part===part)[0].quantity;
    expect([quantity(1,'valve'),quantity(2,'valve'),quantity(1,'driver'),quantity(2,'driver')]).toEqual([3,4,4,5]);
    expect(profileCost(1)).toMatchObject({total:4885000,groupTotals:{'Bio-Node':1080000,'Control Node':725000,Hub:2210000,Lab:870000}});
    expect(profileCost(2)).toMatchObject({total:6135000,groupTotals:{'Bio-Node':2160000,'Control Node':725000,Hub:2380000,Lab:870000}});
  });
  it('locks the approved parts and never invents removed ones',()=>{
    const s=cost();
    expect(replacePart(s,'co2','scd40')).toBe(s);
    const {algae,control,hub,pm}=hardwareProfiles.costOptimized.parts;
    for(const gone of ['lab','adc','level','flow','ambient']) expect(algae).not.toContain(gone);
    for(const gone of ['mcu','temperature','light','lab','adc','power']) expect(control).not.toContain(gone);
    for(const gone of ['mux','co2in','co2out','o2','flow']) expect(hub).not.toContain(gone);
    expect(pm).toEqual([]);
    expect(initialize({...normal,pmEnabled:true},undefined,'costOptimized').pmEnabled).toBe(false);
  });
});
describe('single-sensor Hub sequence',()=>{
  const order=(s:Simulation)=>[...s.sessions].reverse().map(x=>x.sourceId);
  it('brackets every node with ambient and opens at most one selector valve',()=>{
    let s=cost(2);
    for(let t=0;t<3600;t+=tickSeconds) {
      s=advance(s,tickSeconds);
      expect(channels(s,0).filter(c=>['OPEN','OPENING','CLOSING'].includes(channelState(s,0,c.source))).length).toBeLessThanOrEqual(1);
      expect(s.nodes.every(primaryExhaust)).toBe(true);
    }
    expect(order(s).slice(0,7)).toEqual([AMBIENT_SOURCE,'BN-001',AMBIENT_SOURCE,'BN-002',AMBIENT_SOURCE,'BN-003',AMBIENT_SOURCE]);
    expect(order(minutes(cost(1),30)).slice(0,5)).toEqual([AMBIENT_SOURCE,'BN-001',AMBIENT_SOURCE,'BN-003',AMBIENT_SOURCE]);
    expect(s.sessions[0]).toMatchObject({hubId:'HUB-01',samplingState:'PUBLISH',stabilized:true,validity:'VALID'});
  });
  it('interpolates inlet CO₂ between the surrounding ambient sessions',()=>{
    const s=minutes(cost(),15);
    const g=s.measurements['BN-001'];
    const [a,b]=[g.reference!.before,g.reference!.after].map(id=>s.sessions.find(x=>x.id===id)!);
    expect(a.time).toBeLessThan(g.time);expect(b.time).toBeGreaterThan(g.time);
    expect(g.correctedIn).toBeCloseTo(a.co2!+(b.co2!-a.co2!)*(g.time-a.time)/(b.time-a.time),1);
    expect(g.delta).toBeCloseTo(g.correctedIn!-g.correctedOut,1);
  });
  it('marks unstable ambient, short purge, carryover and short stabilization as not quantified',()=>{
    const flagsOf=(s:Simulation)=>Object.values(minutes(s,90).measurements).flatMap(m=>{expect(m.quantified&&m.flags.length>1).toBe(false);return m.flags;});
    let swinging=cost(1,['swing']),seen=false;
    for(let i=0;i<12&&!seen;i++) {swinging=minutes(swinging,10);seen=Object.values(swinging.measurements).some(m=>m.flags.includes('AMBIENT_UNSTABLE')&&!m.quantified);}
    expect(seen).toBe(true);
    expect(flagsOf(cost(1,['carry']))).toContain('CARRYOVER');
    const short=flagsOf(cost(1,[],{purge:10,stabilize:10}));
    expect(short).toEqual(expect.arrayContaining(['PURGE_SHORT','UNSTABLE','REFERENCE_MISSING']));
  });
  it('times out without substitute values and recovers after the sensor is replaced',()=>{
    const failed=minutes(cost(1,['sensor']),30);
    expect(failed.sessions.length).toBeGreaterThan(2);
    expect(failed.sessions.every(x=>x.co2===null&&x.validity==='INVALID')).toBe(true);
    expect(failed.measurements).toEqual({});
    expect(failed.alerts.some(a=>a.rule==='HW-06'&&!a.recovered)).toBe(true);
    const fixed=minutes(service(failed,'BN-001','hardware'),30);
    expect(fixed.measurements['BN-001'].correctedIn).not.toBeNull();
    expect(fixed.alerts.some(a=>a.rule==='HW-06'&&a.recovered)).toBe(true);
  });
  it('drops the Control actuators with the Hub and keeps the culture node running',()=>{
    const s=cost(1,['hub']);
    const [culture,control]=s.nodes;
    expect([flowFor(s,control),lightFor(s,control)]).toEqual([0,0]);
    expect(flowFor(s,culture)).toBeGreaterThan(0);
    expect(rule(s,'HUB-07','BN-003').trip).toBe(true);
    const standard=initialize({...normal,faults:['hub']});
    expect(flowFor(standard,standard.nodes[2])).toBeGreaterThan(0);
  });
  it('answers a manual request with a complete ambient pair, then returns to idle',()=>{
    let s=minutes(manual(cost(),0),5);
    const before=s.sessions.length;
    s=minutes(manual(s,0,'BN-003'),25);
    expect(order(s).slice(before)).toContain('BN-003');
    expect(s.sessions[0].sourceId).toBe(AMBIENT_SOURCE);
    expect(s.hubs[0]).toMatchObject({phase:'IDLE',pending:null});
    expect(s.measurements['BN-003'].reference?.after).not.toBeNull();
  });
  it('forgets every record of a removed vessel, also while its gas waits for a reference',()=>{
    let s=cost(2);
    while(s.hubs[0].pending?.nodeId!=='BN-002') s=advance(s,tickSeconds);
    s=topology(s,'remove','BN-002');
    expect(s.hubs[0].pending).toBeNull();
    s=minutes(s,30);
    expect(JSON.stringify([s.measurements,s.sessions,s.manuals,s.alerts,s.hubs])).not.toContain('BN-002');
  });
});
describe('capability-aware evidence',()=>{
  it('reports only installed sensors in telemetry and none for the Control',()=>{
    const s=minutes(cost(),20);
    const body=inputFor(s,'telemetry','BN-001') as unknown as {metrics:object;availability:object};
    expect(Object.keys(body.metrics)).toEqual(['water_temperature_c','light_lux']);
    expect(body.availability).toMatchObject({ph:'NOT_INSTALLED',airflow_lpm:'NOT_INSTALLED',light_lux:'VALID'});
    expect(runMock(s,'telemetry','BN-001').status).toBe(202);
    expect(runMock(s,'telemetry','BN-001',{...body,metrics:{...body.metrics,ph:7}}).status).toBe(422);
    expect(runMock(s,'telemetry','BN-003').response).toMatchObject({state:'NOT_APPLICABLE'});
    expect(runMock(s,'measurement','BN-001').status).toBe(202);
    for(const n of Object.values(s.history.at(-1)!.nodes)) expect([n.ph,n.flow,n.volume,n.power,n.health,n.rate]).toEqual([null,null,null,null,null,null]);
    expect(maintenance(s,s.nodes[0]).filter(m=>['water','medium','harvest','repair'].includes(m.key)).every(m=>m.hours===null)).toBe(true);
  });
  it('separates initial, manual, stale, invalid and missing pH',()=>{
    let s=cost(1,[],{ph:5.2});
    const n=()=>s.nodes[0];
    expect(observe(s,n(),'ph')).toMatchObject({status:'VALID',source:'MANUAL',stage:'INITIAL'});
    s=advance(s,25*3600);
    expect(observe(s,n(),'ph').status).toBe('STALE');
    expect(rule(s,'BIO-03')).toMatchObject({trip:false,clear:false,status:'STALE'});
    s=recordManual(s,'BN-001','ph');
    expect(rule(s,'BIO-03')).toMatchObject({trip:true,status:'VALID'});
    expect(recordManual(s,'BN-001','ph',44).manuals[0].quality).toBe('INVALID');
    expect(observe({...s,manuals:[]},n(),'ph').status).toBe('NOT_MEASURED');
    expect(recordManual(initialize(normal),'BN-001','ph',7).manuals).toEqual([]);
  });
  it('returns a reason instead of a pass for rules that cannot run',()=>{
    const s=cost(1,['pump','leak']);
    for(const id of ['HW-01','HW-10','BIO-10','BIO-11','GAS-06']) expect(rule(s,id)).toMatchObject({trip:false,clear:false});
    expect(rule(s,'HW-10').status).toBe('NOT_INSTALLED');
    expect(rule(s,'HW-01').status).toBe('NOT_MEASURED');
    expect(rule(recordManual(s,'BN-001','flow'),'HW-01').trip).toBe(true);
    expect(s.alerts.some(a=>['HW-01','HW-10','BIO-11'].includes(a.rule))).toBe(false);
    expect(checks(s).some(c=>c.nodeId==='BN-003'&&c.rule.startsWith('BIO')&&c.status==='VALID')).toBe(false);
  });
  it('derives a mass rate only from a current manual flow reading',()=>{
    // 600 ppm keeps the outlet inside the SCD41 range.
    const settings={co2:600,initialBiomass:1,initialAge:6};
    const bare=minutes(cost(1,[],settings),60);
    expect(bare.measurements['BN-001']).toMatchObject({quantified:true,reportedRate:null,flow:null});
    const measured=minutes(recordManual(cost(1,[],settings),'BN-001','flow'),60);
    expect(measured.measurements['BN-001'].reportedRate).toBeGreaterThan(0);
    expect(parameter(measured,'flow',.6).manuals.some(r=>r.kind==='flow')).toBe(false);
  });
  it('does not lower biological health for absent pH and bounds the agent to the profile',()=>{
    const s=minutes(cost(),40);
    const a=assessment(s,'BN-001');
    expect(a).toMatchObject({biological_score:null,biological_health:'INSUFFICIENT',device_health:'NO_KNOWN_FAULT',confirmed_cause:null});
    expect(assessment(s,'BN-003').biological_health).toBe('NOT_APPLICABLE');
    const p=parseIntent(s,'Thêm nút','BN-001');
    expect(decideProposal(s,p.proposal!,true).nodes).toHaveLength(3);
    expect(parseIntent(s,'Thêm nút 5','BN-001').kind).toBe('unsafe');
  });
});
