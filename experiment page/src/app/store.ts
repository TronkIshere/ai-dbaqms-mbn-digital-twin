import { create } from 'zustand';
import { SCENARIO_SCHEMA, scenarios, type Lang, type Parameter, type Scenario } from '../domain/config';
import { type Slot } from '../domain/hardware';
import { hardwareProfiles, profileIds, type ProfileId } from '../domain/profiles';
import { advance, initialize, manual, parameter, recordManual, replacePart, service, setAlert, topology, type Action, type ManualKind, type Simulation } from '../domain/simulation';
import { decideProposal, dispatchIntent, type Intent } from '../domain/contracts';

export const modes=['assembled','exploded','transparent','xray','section','airflow','biology','gas','electronics','maintenance','isolated','overview'] as const;
export const layers=['containers','liquid','biomass','airflow','sampling','water','pumps','valves','sensors','electronics','wiring','led','filters','hub','labels','dimensions','annotations','maintenance','particles','support','grid'] as const;
export type Mode=typeof modes[number];
export type Layer=typeof layers[number];
export type Camera='iso'|'front'|'rear'|'top'|'side'|'focus'|'fit';
export type Quality='auto'|'low'|'medium'|'high';
export const isPartInspection=(component:string)=>!['overview','hub','pm'].includes(component);
export const assemblyComponent=(owner:string)=>owner==='PM'?'pm':owner.startsWith('HUB-')?'hub':'overview';
const defaults=Object.fromEntries(layers.map(key=>[key,!['dimensions','maintenance','water'].includes(key)])) as Record<Layer,boolean>;
const visible=(value:boolean)=>Object.fromEntries(layers.map(key=>[key,value])) as Record<Layer,boolean>;
const presets:Record<string,Layer[]>={
  fluids:['containers','liquid','biomass','airflow','sampling','water','pumps','valves','hub','labels','support','grid'],
  circuits:['containers','electronics','wiring','led','sensors','pumps','hub','labels','support','grid'],
  instruments:['containers','valves','sensors','sampling','hub','annotations','support','labels','grid'],
};
const pref=(key:string)=>{
  try{return localStorage.getItem('at-' + key);}catch{return null;}
};
const persist=(key:string,value:string)=>{try{localStorage.setItem('at-'+key,value);}catch{ /* storage may be unavailable */ }};
function userScenarios():Scenario[] {
  try{
    const list:unknown=JSON.parse(pref('scenarios')??'[]');
    return Array.isArray(list)?list.flatMap(item=>{const r=SCENARIO_SCHEMA.safeParse(item);return r.success?[r.data]:[]}):[];
  }catch{return [];}
}
type Store={
  sim:Simulation; running:boolean; speed:number; lang:Lang; mode:Mode; explosion:number; animate:-1|0|1;
  camera:Camera; cameraRevision:number; ortho:boolean; rotate:boolean; quality:Quality; reduced:boolean; shadows:boolean;
  layer:Record<Layer,boolean>; selectedNode:string; component:string; sidebar:boolean; inspector:boolean; timeline:boolean;
  treeTab:'system'|'layers'|'scenario'|'catalog'; inspectTab:'component'|'controls'|'maintenance'|'agent';
  bottomTab:'charts'|'hub'|'events'|'api'|'alerts'|'bom'; saved:Scenario[];
  set:<Key extends keyof Store>(key:Key,value:Store[Key])=>void;
  go:(mode:Mode)=>void; frame:(camera:Camera)=>void; focus:(node:string,component:string)=>void; clearPart:()=>void;
  pref:(key:'lang'|'quality'|'reduced'|'shadows',value:string|boolean)=>void;
  toggleLayer:(key:Layer)=>void; layerPreset:(name:string)=>void;
  profile:(id:ProfileId)=>void; logManual:(node:string,kind:ManualKind,value?:number)=>void;
  load:(scenario:Scenario)=>void; save:(scenario:Scenario)=>void; restart:()=>void; step:(seconds:number)=>void;
  edit:(key:Parameter,value:number)=>void; hardware:(slot:Slot,id:string)=>void; service:(node:string,action:Action,percent:number)=>void;
  resize:(key:'count'|'hubs'|'assign'|'toggle'|'remove',value:string|number,hub?:number)=>void;
  measure:(hub:number,id?:string)=>void; acknowledge:(id:string,resolved:boolean)=>void;
  switchSystem:(name:'pmEnabled'|'room')=>void; intent:(result:Intent)=>void; proposal:(result:NonNullable<Intent['proposal']>,accept:boolean)=>void;
};
const savedProfile=profileIds.find(id=>id===pref('hardwareProfile'))??'standard';
const open=(scenario:Scenario,profile:ProfileId)=>advance(initialize(scenario,undefined,profile),4*3600);
const start=open(scenarios[0],savedProfile);
/** Scenarios that need parts or a scale the profile does not have. */
export const fitsProfile=(scenario:Scenario,id:ProfileId)=>{
  const {layout,maxNodes,maxHubs,parts}=hardwareProfiles[id];
  return !layout||(scenario.count<=maxNodes&&scenario.hubs<=maxHubs&&(parts.pm.length>0||!scenario.pmEnabled)&&!scenario.faults.some(f=>f==='oxygen'||f==='blocked'));
};
const cultures=(sim:Simulation)=>sim.nodes.filter(n=>!n.blank).length;
const savedQuality=pref('quality');
export const useApp=create<Store>((set,get)=>({
  sim:start,running:true,speed:60,lang:pref('lang')==='en'?'en':'vi',mode:'assembled',explosion:0,animate:0,
  camera:'iso',cameraRevision:0,ortho:false,rotate:false,quality:savedQuality==='low'||savedQuality==='medium'||savedQuality==='high'?savedQuality:'auto',
  reduced:pref('reduced')==='true',shadows:pref('shadows')!=='false',
  layer:defaults,selectedNode:'BN-001',component:'overview',sidebar:true,inspector:true,timeline:true,
  treeTab:'system',inspectTab:'component',bottomTab:'charts',saved:userScenarios(),
  set:(key,value)=>set({[key]:value} as Pick<Store,typeof key>),
  go:(mode)=>set(s=>({mode,animate:0,explosion:mode==='exploded'?Math.max(s.explosion,.72):0})),
  frame:(camera)=>set(s=>({camera,cameraRevision:s.cameraRevision+1})),
  focus:(selectedNode,component)=>set({selectedNode,component,inspector:true,inspectTab:'component'}),
  clearPart:()=>set(state=>isPartInspection(state.component)?{component:assemblyComponent(state.selectedNode)}:state),
  pref:(key,value)=>{persist(key,String(value));set({[key]:value});},
  toggleLayer:(key)=>set(s=>({layer:{...s.layer,[key]:!s.layer[key]}})),
  layerPreset:(name)=>{
    if(name==='all'||name==='none'){set({layer:visible(name==='all')});return;}
    if(name==='reset'){set({layer:defaults});return;}
    const on=presets[name]??[];
    set({layer:Object.fromEntries(layers.map(k=>[k,on.includes(k)])) as Record<Layer,boolean>});
  },
  profile:(id)=>{
    if(id===get().sim.hardwareProfile) return;
    persist('hardwareProfile',id);
    // A new run is the only way to guarantee that no reading, alert or baseline crosses hardware profiles.
    set(s=>({sim:open(fitsProfile(s.sim.scenario,id)?s.sim.scenario:scenarios[0],id),selectedNode:'BN-001',component:'overview',
      mode:s.mode==='isolated'?'assembled':s.mode,cameraRevision:s.cameraRevision+1}));
  },
  logManual:(node,kind,value)=>set(s=>({sim:recordManual(s.sim,node,kind,value)})),
  load:(scenario)=>set(s=>({sim:initialize(scenario,undefined,s.sim.hardwareProfile,cultures(s.sim)),selectedNode:'BN-001',component:'overview',running:false,mode:'assembled',explosion:0})),
  save:(scenario)=>{
    const saved=[...get().saved.filter(s=>s.id!==scenario.id),scenario].slice(-20);
    persist('scenarios',JSON.stringify(saved));set({saved});
  },
  restart:()=>set(s=>({sim:initialize(s.sim.scenario,s.sim.parts,s.sim.hardwareProfile,cultures(s.sim)),selectedNode:'BN-001',component:'overview'})),
  step:(seconds)=>set(s=>({sim:advance(s.sim,seconds)})),
  edit:(key,value)=>set(s=>({sim:parameter(s.sim,key,value)})),
  hardware:(slot,id)=>set(s=>({sim:replacePart(s.sim,slot,id)})),
  service:(node,action,percent)=>set(s=>({sim:service(s.sim,node,action,percent)})),
  resize:(key,value,hub)=>set(s=>{
    const sim=topology(s.sim,key,value,hub);
    const ownerExists=s.selectedNode==='PM'||sim.nodes.some(n=>n.id===s.selectedNode)||
      sim.hubs.some((_,i)=>s.selectedNode==='HUB-'+String(i+1).padStart(2,'0'));
    return ownerExists?{sim}:{sim,selectedNode:sim.nodes[0].id,component:'overview'};
  }),
  measure:(hub,id)=>set(s=>({sim:manual(s.sim,hub,id)})),
  acknowledge:(id,done)=>set(s=>({sim:setAlert(s.sim,id,done)})),
  switchSystem:(name)=>set(s=>name==='pmEnabled'&&!hardwareProfiles[s.sim.hardwareProfile].parts.pm.length?s:({sim:{...s.sim,[name]:!s.sim[name]}})),
  intent:(intent)=>set(s=>({sim:dispatchIntent(s.sim,intent)})),
  proposal:(intent,accept)=>set(s=>({sim:decideProposal(s.sim,intent,accept)})),
}));
