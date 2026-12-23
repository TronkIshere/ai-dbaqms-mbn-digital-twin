import { useRef, useState } from 'react';
import { Box, ChevronDown, ChevronRight, CircleDot, CircuitBoard, Download, FlaskConical, Layers3, ListTree, Minus, Plus, Radio, Search, Upload, X } from 'lucide-react';
import { fitsProfile, useApp, layers } from './store';
import { localized, SCENARIO_SCHEMA, scenarios } from '../domain/config';
import { hardware, type Slot } from '../domain/hardware';
import { activeAlerts, canRemove, hubId, profileOf } from '../domain/simulation';
import { currency, download, useLabels } from './ui';
import { installedParts, parts } from '../scene/parts';

function Tree({onClose}:{onClose:()=>void}) {
  const s=useApp(a=>a.sim);
  const selectedNode=useApp(a=>a.selectedNode);
  const selectedPart=useApp(a=>a.component);
  const focus=useApp(a=>a.focus);
  const resize=useApp(a=>a.resize);
  const lang=useApp(a=>a.lang);
  const l=useLabels();
  const [open,setOpen]=useState<string[]>([]);
  const [filter,setFilter]=useState('');
  const {layout,maxNodes,maxHubs,parts:kit}=profileOf(s);
  const sizes=layout?Array.from({length:layout.algae[1]-layout.algae[0]+1},(_,i)=>layout.algae[0]+1+i):[1,3,5,20,100];
  const groups=[...s.nodes.map(n=>({id:n.id,title:n.blank?l('blank'):l('algae'),components:installedParts(s,n.id).filter(id=>id!=='adc'||s.parts.ph==='ph-analog'),color:n.blank?'control':!n.active?'idle':'',
    fault:activeAlerts(s).some(a=>a.nodeId===n.id&&a.severity!=='info')})),
    ...s.hubs.map((_,i)=>({id:hubId(i),title:l('sharedHub'),components:kit.hub,color:'instrument',fault:s.hubs[i].phase==='ERROR'})),
    ...(kit.pm.length?[{id:'PM',title:l('dryBranch'),components:kit.pm,color:'pm',fault:false}]:[])];
  const matches=groups.filter(g=>[g.id,g.title,...g.components.map(id=>localized(lang,parts[id].name))].some(k=>k.toLowerCase().includes(filter.toLowerCase())));
  const pick=(id:string,part:string)=>{focus(id,part);onClose();};
  return <>
    <div className="side-title px-[15px] pt-4.5 pb-[11px]">
      <p className="eyebrow flex items-center gap-[7px] uppercase"><span className="mini-dot"/>{l('workspace')}</p>
      <h2>{l('navigation')}</h2>
    </div>
    <div className="search-row flex gap-[7px] items-center px-2 py-0 min-h-[33px]"><Search size={15}/><input value={filter} onChange={e=>setFilter(e.target.value)} aria-label={l('jump')} placeholder={l('jump')+'…'}/></div>
    <div className="tree-top px-[15px] pt-0 pb-1.5 flex justify-between uppercase"><span>{l('tree')}</span><small>{matches.length}</small></div>
    <div className="tree-list px-2 py-0 flex-auto min-h-10.5 scroll-area">
      {matches.map(g=>{
        const show=open.includes(g.id);
        const title=g.id==='PM'?'PM / HEPA':g.id;
        return <div key={g.id}>
          <div className={'tree-row flex items-center min-h-[47px] mx-0 my-px '+(selectedNode===g.id?'tree-selected':'')}>
            <button className="tree-chevron w-5.5 min-w-5.5 h-7 ml-px icon-btn" aria-label={(show?l('hide'):l('expand'))+' '+title} aria-expanded={show} onClick={()=>setOpen(show?open.filter(id=>id!==g.id):[...open,g.id])}>{show?<ChevronDown size={13}/>:<ChevronRight size={13}/>}</button>
            <button className="tree-item min-w-0 flex-auto text-left flex gap-[7px] items-center pl-0 pr-2 py-[5px]" onClick={()=>pick(g.id,g.id==='PM'?'pm':g.id.startsWith('HUB')?'hub':'overview')}>
              <span className={'tree-glyph w-6.5 h-6.5 grid place-items-center flex-none '+g.color}>{g.id==='PM'?<Layers3 size={15}/>:g.id.startsWith('HUB')?<Radio size={15}/>:<FlaskConical size={15}/>}</span>
              <span><b>{title}</b><small>{g.title}</small></span><i className={'tree-dot w-1.5 h-1.5 rounded-[50%] flex-none '+(g.fault?'warning':g.color)} />
            </button>
          </div>
          {show&&<div className="tree-parts pl-2 grid gap-px">{g.components.map(id=><button key={id} className={selectedNode===g.id&&selectedPart===id?'active':''} aria-pressed={selectedNode===g.id&&selectedPart===id} onClick={()=>pick(g.id,id)}>
            <Box size={12}/>{localized(lang,parts[id].name)}
          </button>)}</div>}
        </div>;
      })}
    </div>
    <div className="network-panel mt-auto px-[13px] pt-[11px] pb-[13px]">
      <div className="tiny-heading flex items-center gap-1.5 uppercase">{l('network')}<span>{s.nodes.length} N</span></div>
      <div className="network-pills mx-0 my-[9px] grid grid-cols-[repeat(5,1fr)] gap-1">{sizes.map(n=><button key={n} className={layout?'col-span-2 whitespace-nowrap':''} aria-label={layout?(n-1)+' Bio-Node + 1 Control':n+' Bio-Node'} aria-pressed={s.nodes.length===n} onClick={()=>resize('count',n)}>{layout?(n-1)+' + Control':n}</button>)}</div>
      <div className="network-links flex items-center gap-1 mb-1.5">
        <button title={l('removeNode')} onClick={()=>resize('remove',selectedNode)} disabled={!canRemove(s,selectedNode)}><Minus size={13}/></button>
        <button title={l('addNode')} onClick={()=>resize('count',s.nodes.length+1)} disabled={s.nodes.length>=maxNodes}><Plus size={13}/></button>
        <label>{l('hubs')} <input aria-label={l('hubs')} type="number" min={1} max={Math.min(maxHubs,s.nodes.length)} disabled={maxHubs===1} value={s.hubs.length} onChange={e=>resize('hubs',e.target.valueAsNumber)}/></label>
      </div>
      <small>{layout?localized(lang,['Một hoặc hai bình tảo dùng chung một Control và một Hub.','One or two cultures share one Control and one Hub.']):l('configNote')}</small>
    </div>
  </>;
}
function Layers() {
  const state=useApp(s=>s.layer);
  const toggle=useApp(s=>s.toggleLayer);
  const preset=useApp(s=>s.layerPreset);
  const l=useLabels();
  return <div className="side-content p-3.5 min-h-0 flex-1">
    <h2>{l('layers')}</h2>
    <div className="button-row">{(['all','none','reset'] as const).map(key=><button className="small-btn" key={key} onClick={()=>preset(key)}>{l(key)}</button>)}</div>
    <div className="button-row">{(['fluids','circuits','instruments'] as const).map(key=><button className="small-btn" key={key} onClick={()=>preset(key)}>{l(key)}</button>)}</div>
    <ul className="check-list px-0 py-2 m-0 list-none grid gap-0">{layers.map(key=><li key={key}><label><input type="checkbox" checked={state[key]} onChange={()=>toggle(key)}/>{l(key)}</label></li>)}</ul>
  </div>;
}
function Scenarios() {
  const sim=useApp(s=>s.sim);
  const lang=useApp(s=>s.lang);
  const saved=useApp(s=>s.saved);
  const save=useApp(s=>s.save);
  const load=useApp(s=>s.load);
  const l=useLabels();
  const [title,setTitle]=useState('');
  const [error,setError]=useState('');
  const input=useRef<HTMLInputElement>(null);
  const config=(text:string)=>SCENARIO_SCHEMA.parse({
    id:'custom-'+(Date.now().toString(36)),label:[text,text],description:sim.scenario.description,settings:{...sim.settings},
    faults:sim.faults,count:sim.nodes.length,hubs:sim.hubs.length,pmEnabled:sim.pmEnabled,room:sim.room,startHour:sim.scenario.startHour,seed:sim.scenario.seed,
  });
  return <div className="side-content p-3.5 min-h-0 flex-1">
    <h2>{l('chooseScenario')}</h2>
    <p className="muted">{localized(lang,sim.scenario.description)}</p>
    <div className="scenario-list grid mx-0 my-[9px] gap-[3px]">
      {[...scenarios,...saved].filter(item=>fitsProfile(item,sim.hardwareProfile)).map(item=><button key={item.id} className={item.id===sim.scenario.id?'active':''}
        onClick={()=>{setError('');load(item);}}><CircleDot size={13}/><span>{localized(lang,item.label)}</span></button>)}
    </div>
    <label className="field-label">{l('profileName')}<input value={title} maxLength={120} onChange={e=>setTitle(e.target.value)} /></label>
    <button className="small-btn" disabled={!title.trim()} onClick={()=>{save(config(title.trim()));setTitle('');}}>{l('saveScenario')}</button>
    <div className="button-row">
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={async e=>{
        const file=e.target.files?.[0];
        e.target.value='';
        if(!file)return;
        try {
          if(file.size>100000) throw new Error('Size');
          const item=SCENARIO_SCHEMA.parse(JSON.parse(await file.text()));
          if(!fitsProfile(item,sim.hardwareProfile)) throw new Error('Profile');
          save(item);load(item);setError('');
        } catch {setError(l('invalidScenario'));}
      }}/>
      <button className="small-btn" onClick={()=>input.current?.click()}><Upload size={13}/>{l('import')}</button>
      <button className="small-btn" onClick={()=>download('scenario.json',config(title.trim()||localized(lang,sim.scenario.label)))}><Download size={13}/>{l('export')}</button>
    </div>
    {error&&<p className="error" role="alert">{error}</p>}
  </div>;
}
function Catalog() {
  const l=useLabels();
  const focus=useApp(s=>s.focus);
  const node=useApp(s=>s.selectedNode);
  const s=useApp(s=>s.sim);
  const [filter,setFilter]=useState('');
  const owners=[...new Set([node,...s.nodes.map(n=>n.id),...s.hubs.map((_,i)=>hubId(i)),'PM'])];
  const place=(slot:string)=>owners.flatMap(owner=>installedParts(s,owner).filter(id=>parts[id].slot===slot).map(id=>[owner,id] as const))[0];
  // A fixed profile lists only the options it installs. Its prices live in the budget tab.
  const fixedKit=profileOf(s).selection;
  const items=hardware.filter(h=>h.name.toLowerCase().includes(filter.toLowerCase())&&(!fixedKit||(fixedKit[h.slot as Slot]===h.id&&place(h.slot))));
  return <div className="side-content p-3.5 min-h-0 flex-1">
    <h2>{l('catalog')}</h2>
    <label className="search-row flex gap-[7px] items-center px-2 py-0 min-h-[33px]"><Search size={15}/><input value={filter} onChange={e=>setFilter(e.target.value)} aria-label={l('catalog')} placeholder="SCD41, ESP32…"/></label>
    <div className="catalog-list grid mx-0 my-[9px] gap-[3px]">{items.map(h=>
      <button key={h.id} onClick={()=>{
        const target=place(h.slot);
        if(!target) {
          useApp.getState().set('bottomTab','bom');useApp.getState().set('timeline',true);return;
        }
        focus(...target);
      }}><CircuitBoard size={15}/><span><b>{h.name}</b><small>{h.maker}{fixedKit?'':' · '+currency(h.cost)}</small></span><ChevronRight size={14}/></button>)}
    </div>
  </div>;
}
export function Sidebar({mobileClose}:{mobileClose:()=>void}) {
  const tab=useApp(s=>s.treeTab);
  const set=useApp(s=>s.set);
  const l=useLabels();
  return <aside id="system-sidebar" className="sidebar h-full min-w-0 flex flex-col" aria-label={l('navigation')}>
    <div className="side-tabs flex gap-[5px] min-h-[43px] items-center px-3 py-0">
      {([['system',ListTree],['layers',Layers3],['scenario',FlaskConical],['catalog',CircuitBoard]] as const).map(([key,Icon])=>
        <button key={key} title={l(key)} aria-label={l(key)} aria-pressed={tab===key} className={tab===key?'active':''} onClick={()=>set('treeTab',key)}><Icon size={17}/></button>)}
      <button title={l('close')} aria-label={l('close')} className="drawer-close icon-btn" onClick={mobileClose}><X size={17}/></button>
    </div>
    {tab==='system'?<Tree onClose={mobileClose}/>:tab==='layers'?<Layers/>:tab==='scenario'?<Scenarios/>:<Catalog/>}
  </aside>;
}
