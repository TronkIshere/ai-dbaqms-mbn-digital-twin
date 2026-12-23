import { beforeEach, describe, expect, it, vi } from 'vitest';

const memory=new Map<string,string>();
const load=async()=>{vi.resetModules();return {...await import('./store'),...await import('../domain/config'),...await import('../domain/simulation')};};
beforeEach(()=>{
  memory.clear();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>{memory.set(k,v);}});
});
describe('hardware profile switch',()=>{
  it('opens in Standard, switches repeatedly without leftovers and restores the saved profile',async()=>{
    const first=await load();
    const app=first.useApp;
    expect(app.getState().sim.hardwareProfile).toBe('standard');
    const standard=JSON.stringify(app.getState().sim);
    app.getState().focus('PM','fan');
    app.getState().profile('costOptimized');
    const compact=app.getState();
    expect(compact.sim.nodes.map(n=>n.id)).toEqual(['BN-001','BN-003']);
    expect([compact.selectedNode,compact.component]).toEqual(['BN-001','overview']);
    expect(compact.sim.sessions.length).toBeGreaterThan(0);
    expect(memory.get('at-hardwareProfile')).toBe('costOptimized');
    const compactState=JSON.stringify(compact.sim);
    for(let i=0;i<3;i++) {
      app.getState().profile('standard');
      expect(JSON.stringify(app.getState().sim)).toBe(standard);
      app.getState().profile('costOptimized');
      expect(JSON.stringify(app.getState().sim)).toBe(compactState);
    }
    const again=await load();
    expect(again.useApp.getState().sim.hardwareProfile).toBe('costOptimized');
    memory.set('at-hardwareProfile','unknown');
    expect((await load()).useApp.getState().sim.hardwareProfile).toBe('standard');
  });
  it('leaves scenarios the profile cannot run and keeps the chosen size on restart',async()=>{
    const {useApp:app,fitsProfile,scenarios}=await load();
    app.getState().load(scenarios.find(s=>s.id==='high-pm')!);
    app.getState().profile('costOptimized');
    expect(app.getState().sim.scenario.id).toBe(scenarios[0].id);
    for(const id of ['high-pm','large','oxygen','shared']) expect(fitsProfile(scenarios.find(s=>s.id===id)!,'costOptimized')).toBe(false);
    expect(scenarios.every(s=>fitsProfile(s,'standard'))).toBe(true);
    app.getState().resize('count',3);
    app.getState().restart();
    expect(app.getState().sim.nodes).toHaveLength(3);
    app.getState().switchSystem('pmEnabled');
    expect(app.getState().sim.pmEnabled).toBe(false);
    app.getState().focus('BN-002','pump');
    app.getState().resize('remove','BN-002');
    expect(app.getState().selectedNode).toBe('BN-001');
  });
});
