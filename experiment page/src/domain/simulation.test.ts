import { describe, expect, it } from 'vitest';
import { scenarios, SCENARIO_SCHEMA } from './config';
import { bom, compatibility } from './hardware';
import { advance, density, flowFor, gasMass, initialize, maintenance, parameter, particleFilter, primaryExhaust, recordManual, replacePart, samplingOpen, service, setAlert, topology, valveAt, type Simulation } from './simulation';
import { assessment, decideProposal, dispatchIntent, inputFor, parseIntent, runMock, telemetrySchema } from './contracts';

const scenario=(id:string)=>scenarios.find(s=>s.id===id)!;
describe('clock and transport',()=>{
  it('reproduces identical sessions, keeps immutable input, and preserves the blank',()=>{
    const base=initialize(scenario('normal'));
    expect(base.nodes.map(n=>n.blank)).toEqual([false,false,true]);
    const a=advance(base,3600);
    const b=advance(initialize(scenario('normal')),3600);
    expect(a.measurements).toEqual(b.measurements);
    expect(a.history).toEqual(b.history);
    expect(base.clock).toBe(0);
    expect(a.nodes[2].mass).toBe(0);
    expect(a.clock).toBe(3600);
  });
  it('enables gas sampling for exactly the open branch while exhaust stays independent',()=>{
    const base=advance(initialize(scenario('normal')),15);
    expect(base.hubs[0].phase).toBe('PURGE');
    expect(base.nodes.map(n=>valveAt(base,n))).toEqual(['OPEN','CLOSED','CLOSED']);
    expect(base.nodes.map(n=>samplingOpen(base,n))).toEqual([true,false,false]);
    const failed=advance(initialize(scenario('valve')),15);
    expect(failed.hubs[0].phase).toBe('ERROR');
    expect(failed.nodes.every(primaryExhaust)).toBe(true);
    expect(failed.nodes.every(n=>!samplingOpen(failed,n))).toBe(true);
  });
  it('reports signed gas-mass deltas and gates uncertainty',()=>{
    expect(gasMass(1,100,25,101.325)).toBeCloseTo(.0108,4);
    expect(gasMass(1,-100,25,101.325)).toBeLessThan(0);
    const s=advance(initialize(scenario('oxygen')),250);
    expect(s.measurements['BN-001'].uncertainty).toBeGreaterThan(0);
    expect(s.measurements['BN-001'].oxygen).toBeNull();
    expect(s.measurements['BN-001'].flags).toContain('O2_UNRESOLVED');
  });
  it('advances seven days and bounds telemetry history',()=>{
    const s=advance(initialize(scenario('normal')),604800);
    expect(s.clock).toBe(604800);
    expect(s.history.length).toBeLessThanOrEqual(480);
    expect(s.nodes[0].age).toBeCloseTo(9);
  });
});
describe('operations',()=>{
  it('replenishes without growing biomass, harvests mass and creates a new batch',()=>{
    const base=initialize(scenario('maintenance'));
    const watered=service(base,'BN-001','water',30);
    expect(watered.nodes[0].mass).toBe(base.nodes[0].mass);
    expect(density(watered.nodes[0])).toBeLessThan(density(base.nodes[0]));
    expect(maintenance(watered,watered.nodes[0])[0].hours).toBeGreaterThan(maintenance(base,base.nodes[0])[0].hours!);
    const harvested=service(watered,'BN-001','harvest',25);
    expect(harvested.nodes[0].mass).toBeCloseTo(base.nodes[0].mass*.75);
    const replaced=service(harvested,'BN-001','replace');
    expect(replaced.nodes[0].batch).not.toBe(base.nodes[0].batch);
    expect(replaced.nodes[0].age).toBe(0);
  });
  it('captures and recovers a low-flow alert after repair',()=>{
    const base=initialize(scenario('pump'));
    expect(flowFor(base,base.nodes[0])).toBe(0);
    expect(base.alerts.some(a=>a.rule==='HW-01'&&!a.recovered)).toBe(true);
    const restored=service(base,'BN-001','repair');
    expect(restored.alerts.some(a=>a.rule==='HW-01'&&a.recovered)).toBe(true);
  });
  it('raises an alert again when a person resolved it but the cause remains',()=>{
    const pump=scenarios.find(s=>s.faults.includes('pump'))!;
    const open=(s:Simulation)=>s.alerts.filter(a=>a.rule==='HW-01'&&!a.recovered);
    const broken=advance(initialize(pump),600);
    const resolved=setAlert(broken,open(broken)[0].id,true);
    expect(open(advance(resolved,60))).toHaveLength(0);
    expect(open(advance(resolved,600))).toHaveLength(1);
  });
  it('ends the alerts of a culture when the next batch starts',()=>{
    let s=recordManual(initialize(scenario('normal'),undefined,'costOptimized',2),'BN-001','od',1);
    s=recordManual(advance(s,3600),'BN-001','od',.5);
    const declining=(s:Simulation)=>s.alerts.some(a=>a.rule==='BIO-08'&&!a.recovered);
    expect(declining(s)).toBe(true);
    expect(declining(advance(service(s,'BN-001','batch'),3600))).toBe(false);
  });
  it('flags the telemetry of every vessel that lost its connection',()=>{
    const s=advance(initialize(scenario('shared')),300);
    const lost=s.nodes.filter(n=>(inputFor(s,'telemetry',n.id) as {quality_flags:string[]}).quality_flags.includes('MISSING_TELEMETRY')).map(n=>n.id);
    expect(lost).toEqual(['BN-001','BN-003','BN-005']);
  });
  it('updates the cost, warns for address collision, and protects invalid swaps',()=>{
    const base=initialize(scenario('normal'));
    const swap=replacePart(base,'co2','scd40');
    expect(bom(base.parts,3,1,false).total-bom(swap.parts,3,1,false).total).toBe(460000);
    expect(replacePart(base,'co2','pump')).toBe(base);
    const conflict=replacePart(swap,'mux','no-mux');
    expect(compatibility(conflict.parts,1,.2,0,480,0)).toContain('I2C_ADDRESS');
    expect(bom(base.parts,20,2,true).total).toBeGreaterThan(bom(base.parts,3,1,false).total);
  });
  it('keeps PM separate and uses live filter load',()=>{
    const blocked=initialize(scenario('blocked'));
    const cleared=service(blocked,'BN-001','filter');
    expect(particleFilter(cleared).cadr).toBeGreaterThan(particleFilter(blocked).cadr);
    expect(cleared.settings.co2).toBe(blocked.settings.co2);
  });
  it('clamps unsafe inputs and validates custom scenarios',()=>{
    const base=initialize(scenario('normal'));
    expect(parameter(base,'flow',-15).settings.flow).toBe(0);
    expect(SCENARIO_SCHEMA.safeParse({...scenario('normal'),count:101}).success).toBe(false);
    expect(SCENARIO_SCHEMA.parse(JSON.parse(JSON.stringify(scenario('normal'))))).toEqual(scenario('normal'));
    const expanded=topology(topology(base,'count',100),'hubs',12);
    expect(expanded.nodes[98].hub).toBeLessThan(12);
  });
});
describe('simulated services',()=>{
  it('rejects malformed telemetry and separates gas sessions',()=>{
    const s=advance(initialize(scenario('normal')),240);
    const body=inputFor(s,'telemetry','BN-001');
    expect(telemetrySchema.safeParse(body).success).toBe(true);
    expect(runMock(s,'telemetry','BN-001',{source:'REAL'}).status).toBe(422);
    expect(runMock(s,'measurement','BN-001').status).toBe(202);
    expect(JSON.stringify(body)).not.toContain('co2_out_ppm');
  });
  it('identifies mock AI and requires approval in bounds',()=>{
    const s=initialize(scenario('normal'));
    expect(assessment(s,'BN-001').model_id).toContain('SIMULATED');
    const proposal=parseIntent(s,'Giảm LED BN-001 60','BN-001').proposal!;
    const proposed=dispatchIntent(s,parseIntent(s,'Giảm LED BN-001 60','BN-001'));
    expect(proposed.overrides).toEqual({});
    expect(decideProposal(s,proposal,true).overrides['BN-001'].ledPower).toBe(60);
    expect(parseIntent(s,'Tắt tất cả sục khí','BN-001').kind).toBe('unsafe');
  });
});
