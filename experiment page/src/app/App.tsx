import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Activity, Bell, Box, ChevronDown, CircleHelp, FlaskConical, Layers3, Maximize, Minimize, PanelLeft, PanelRight, Pause, Play, RotateCcw, Settings2, SkipForward, Waypoints, X } from 'lucide-react';
import { localized } from '../domain/config';
import { isLight, tickSeconds } from '../domain/simulation';
import { reportedAmbient } from '../domain/observations';
import { parts } from '../scene/parts';
import { ProfileSwitch } from './HardwareProfile';
import { Inspector } from './Inspector';
import { Sidebar } from './Sidebar';
import { Telemetry } from './Telemetry';
import { isPartInspection, modes, useApp, type Camera, type Mode, type Quality } from './store';
import { clockText, fixed, useLabels } from './ui';

const Viewport=lazy(()=>import('../scene/Viewport').then(m=>({default:m.Viewport})));
const quickViews:Mode[]=['assembled','exploded','transparent','airflow','electronics'];
const cameras:Camera[]=['iso','front','rear','top','side','focus','fit'];
const speeds=[1,10,60,600,3600];
function useSimulationClock() {
  useEffect(()=>{
    let remainder=0;
    let before=performance.now();
    let wasRunning=false;
    const tick=window.setInterval(()=>{
      const now=performance.now();
      const state=useApp.getState();
      if(state.running&&wasRunning) {
        remainder+=Math.min(.60,(now-before)/1000)*state.speed;
        const step=Math.floor(remainder/tickSeconds)*tickSeconds;
        if(step>0){remainder-=step;state.step(step);}
      } else remainder=0;
      wasRunning=state.running;
      before=now;
    },225);
    return ()=>window.clearInterval(tick);
  },[]);
  useEffect(()=>{
    let id=0;
    let before=0;
    const loop=(now:number)=>{
      const state=useApp.getState();
      if(state.mode==='exploded'&&state.animate) {
        const next=Math.max(0,Math.min(1,state.explosion+state.animate*Math.min(.07,(now-before)/1000)*.46));
        state.set('explosion',next);
        if(next===0||next===1)state.set('animate',0);
      }
      before=now;
      id=requestAnimationFrame(loop);
    };
    id=requestAnimationFrame(loop);
    return ()=>cancelAnimationFrame(id);
  },[]);
}
function Settings({close}:{close:()=>void}) {
  const l=useLabels();
  const lang=useApp(s=>s.lang);
  const pref=useApp(s=>s.pref);
  const quality=useApp(s=>s.quality);
  const reduced=useApp(s=>s.reduced);
  const shadows=useApp(s=>s.shadows);
  const ortho=useApp(s=>s.ortho);
  const speed=useApp(s=>s.speed);
  const rotate=useApp(s=>s.rotate);
  const set=useApp(s=>s.set);
  const container=useRef<HTMLDialogElement>(null);
  useEffect(()=>{container.current?.showModal();},[]);
  return <dialog ref={container} className="settings-dialog max-w-[min(330px,94vw)] w-full m-auto p-3.5" onCancel={close}>
    <div className="data-heading"><h2><Settings2 size={17}/>{l('settings')}</h2><button className="icon-btn" aria-label={l('close')} onClick={close}><X size={18}/></button></div>
    <div className="mb-2.5"><ProfileSwitch/></div>
    <label className="field-label">{l('language')}<select value={lang} onChange={e=>pref('lang',e.target.value)}><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>
    <label className="field-label">{l('quality')}<select value={quality} onChange={e=>pref('quality',e.target.value as Quality)}>
      {(['auto','low','medium','high'] as const).map(q=><option key={q} value={q}>{l(q)}</option>)}
    </select></label>
    <label className="field-label">{lang==='vi'?'Tốc độ tùy chỉnh':'Custom speed'} (×)
      <input type="number" min={1} max={10800} value={speed} onChange={e=>set('speed',Math.max(1,Math.min(10800,e.target.valueAsNumber||1)))}/>
    </label>
    <label className="check"><input type="checkbox" checked={ortho} onChange={e=>set('ortho',e.target.checked)}/>{l('ortho')}</label>
    <label className="check"><input type="checkbox" checked={rotate} onChange={e=>set('rotate',e.target.checked)}/>{l('rotate')}</label>
    <label className="check"><input type="checkbox" checked={reduced} onChange={e=>pref('reduced',e.target.checked)}/>{l('reduced')}</label>
    <label className="check"><input type="checkbox" checked={shadows} onChange={e=>pref('shadows',e.target.checked)}/>{l('shadows')}</label>
    <p className="muted">{l('shortcuts')}</p>
  </dialog>;
}
function Toolbar({left,right}:{left:()=>void;right:()=>void}) {
  const l=useLabels();
  const s=useApp(a=>a.sim);
  const lang=useApp(a=>a.lang);
  const running=useApp(a=>a.running);
  const speed=useApp(a=>a.speed);
  const set=useApp(a=>a.set);
  const step=useApp(a=>a.step);
  const restart=useApp(a=>a.restart);
  const [settings,setSettings]=useState(false);
  const [full,setFull]=useState(false);
  const [jump,setJump]=useState(false);
  const dt=s.clock+s.scenario.startHour*3600;
  const toggleFull=async()=>{
    if(!document.fullscreenEnabled){setFull(v=>!v);return;}
    try{
      if(document.fullscreenElement){await document.exitFullscreen();setFull(false);}
      else{await document.documentElement.requestFullscreen();setFull(true);}
    }catch{setFull(v=>!v);}
  };
  useEffect(()=>{
    const listener=()=>setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange',listener);
    return ()=>document.removeEventListener('fullscreenchange',listener);
  },[]);
  return <header className="topbar flex gap-4 items-center px-5 py-0 z-20">
    <div className="brand flex gap-2.5 items-center flex-none">
      <div className="brand-symbol h-[35px] w-[35px] grid place-items-center"><Waypoints size={23} strokeWidth={1.7}/></div>
      <div><strong>AI-DBAQMS-MBN</strong><small>{l('subbrand')}</small></div>
    </div>
    <div className="toolbar-divider h-7 w-px"/>
    <div className="top-context flex items-center gap-2 min-w-[85px] whitespace-nowrap"><FlaskConical size={15}/><span>{localized(lang,s.scenario.label)}</span></div>
    <div className="profile-switch flex-none max-[930px]:hidden"><ProfileSwitch/></div>
    <div className="top-spacer flex-1"/>
    <div className="sim-clock flex items-center gap-2 whitespace-nowrap" title={l('clock')}>
      <span>{l('day')} {String(1+Math.floor(dt/86400)).padStart(2,'0')}</span><b>{clockText(dt)}</b><i className={isLight(s)?'daytime':'nighttime'}/>
    </div>
    <div className="transport flex items-center gap-[5px]">
      <button className={'play-button min-h-[33px] px-2.5 py-0 flex items-center gap-1.5 whitespace-nowrap '+(running?'is-running':'')} aria-label={running?l('pause'):l('run')} title={running?l('pause'):l('run')} onClick={()=>set('running',!running)}>
        {running?<Pause size={15} fill="currentColor"/>:<Play size={15} fill="currentColor"/>}<span>{running?l('pause'):l('run')}</span>
      </button>
      <select aria-label={l('clock')+' ×'} value={speed} onChange={e=>set('speed',Number(e.target.value))}>{[...new Set([...speeds,speed])].sort((a,b)=>a-b).map(s=><option key={s} value={s}>{new Intl.NumberFormat(lang==='vi'?'vi':'en').format(s)}×</option>)}</select>
      <div className="jump-wrap relative">
        <button className="top-icon" title={l('step')} aria-label={l('step')} aria-expanded={jump} onClick={()=>setJump(!jump)}><SkipForward size={17}/></button>
        {jump&&<div className="jump-menu absolute right-0 top-9.5 w-max grid p-1">
          {( [[tickSeconds,l('step')],[3600,'+1 h'],[86400,'+1 d'],[604800,'+7 d']] as const).map(([seconds,label])=><button key={seconds} onClick={()=>{step(seconds);setJump(false);}}>{label}</button>)}
        </div>}
      </div>
      <button className="top-icon reset-top" title={l('restart')} aria-label={l('restart')} onClick={restart}><RotateCcw size={17}/></button>
    </div>
    <div className="top-tools flex items-center gap-[5px]">
      <button className="top-icon mobile-draw" onClick={left} title={l('navigation')} aria-label={l('navigation')}><PanelLeft size={17}/></button>
      <button className="top-icon mobile-draw" onClick={right} title={l('inspector')} aria-label={l('inspector')}><PanelRight size={17}/></button>
      <button className="top-icon full-btn" onClick={toggleFull} title={l('fullscreen')} aria-label={l('fullscreen')}>{full?<Minimize size={17}/>:<Maximize size={17}/>}</button>
      <button className="top-icon" title={l('settings')} aria-label={l('settings')} onClick={()=>setSettings(true)}><Settings2 size={18}/></button>
    </div>
    {settings&&<Settings close={()=>setSettings(false)}/>}
  </header>;
}
function Modebar() {
  const l=useLabels();
  const mode=useApp(s=>s.mode);
  const go=useApp(s=>s.go);
  const frame=useApp(s=>s.frame);
  const set=useApp(s=>s.set);
  const camera=useApp(s=>s.camera);
  const sidebar=useApp(s=>s.sidebar);
  const inspector=useApp(s=>s.inspector);
  const explosion=useApp(s=>s.explosion);
  const animate=useApp(s=>s.animate);
  return <>
    <div className="modebar min-h-[43px] flex-none flex items-center gap-1.5 px-[9px] py-0 z-4">
      <button className="mode-icon icon-btn" aria-label={l('collapseNav')} aria-pressed={!sidebar} onClick={()=>set('sidebar',!sidebar)}><PanelLeft size={16}/></button>
      <div className="view-tabs flex gap-[3px] items-center flex-1 min-w-0 overflow-auto">{quickViews.map(key=><button key={key} className={mode===key?'active':''} aria-pressed={mode===key} onClick={()=>go(key)}>
        {key==='assembled'&&<Box size={15}/>}
        {key==='exploded'&&<Layers3 size={15}/>}
        {l(key)}
      </button>)}</div>
      <label className="mode-select relative min-w-0"><select value={mode} aria-label={l('view')} onChange={e=>go(e.target.value as Mode)}>{modes.map(key=><option key={key} value={key}>{l(key)}</option>)}</select><ChevronDown size={13}/></label>
      <label className="mode-select relative min-w-0 camera-pick"><select aria-label={l('iso')} value={camera} onChange={e=>frame(e.target.value as Camera)}>{cameras.map(key=><option key={key} value={key}>{l(key)}</option>)}</select><ChevronDown size={13}/></label>
      <button className="mode-icon icon-btn" aria-label={l('collapseInspector')} aria-pressed={!inspector} onClick={()=>set('inspector',!inspector)}><PanelRight size={16}/></button>
    </div>
    {mode==='exploded'&&<div className="explosion-controls flex items-center gap-2 px-2.5 py-1.5 z-3">
      <label htmlFor="exploded-slider">{l('explodedLabel')} <b>{Math.round(explosion*100)}%</b></label>
      <input id="exploded-slider" type="range" min={0} max={100} value={Math.round(explosion*100)} onChange={e=>{set('animate',0);set('explosion',e.target.valueAsNumber/100);}}/>
      <button className="small-btn" onClick={()=>set('animate',animate===-1?0:-1)}>{animate===-1?l('pause'):l('assemble')}</button>
      <button className="small-btn" onClick={()=>set('animate',animate===1?0:1)}>{animate===1?l('pause'):l('disassemble')}</button>
    </div>}
  </>;
}
function Footer() {
  const l=useLabels();
  const sim=useApp(s=>s.sim);
  const r=useApp(s=>s.running);
  const set=useApp(s=>s.set);
  const warning=sim.alerts.find(a=>!a.recovered&&!a.acknowledged&&a.severity==='critical');
  return <footer className="workspace-footer flex items-center gap-3 overflow-hidden px-[13px] py-0 whitespace-nowrap">
    <span className="footer-state"><Activity size={13}/><b>{r?l('running'):l('paused')}</b></span>
    <span>{l('simulationOnly')}</span>
    <span className="footer-spacer flex-1"/>
    <button onClick={()=>{set('timeline',true);set('bottomTab','alerts');}} className={warning?'footer-alert':''} aria-label={l('viewAlert')}>
      <Bell size={13}/>{warning?warning.rule+' · '+warning.nodeId:fixed(reportedAmbient(sim),0)+' ppm'}
    </button>
    <span className="footer-source"><CircleHelp size={13}/> {l('research')}</span>
  </footer>;
}
function MobilePartActions({open}:{open:()=>void}) {
  const l=useLabels();
  const lang=useApp(s=>s.lang);
  const selected=useApp(s=>s.component);
  const owner=useApp(s=>s.selectedNode);
  const clear=useApp(s=>s.clearPart);
  if(!isPartInspection(selected)||!parts[selected])return null;
  return <div className="mobile-part-actions">
    <button onClick={open} aria-label={l('openPartDetails')}>
      <Box size={15}/><span><small>{owner}</small>{localized(lang,parts[selected].name)}</span><PanelRight size={15}/>
    </button>
    <button aria-label={l('returnPart')} onClick={clear}><RotateCcw size={15}/></button>
  </div>;
}
export function App() {
  useSimulationClock();
  const l=useLabels();
  const lang=useApp(s=>s.lang);
  const sidebar=useApp(s=>s.sidebar);
  const inspector=useApp(s=>s.inspector);
  const timeline=useApp(s=>s.timeline);
  const [drawer,setDrawer]=useState<'system'|'inspector'|null>(null);
  useEffect(()=>{document.documentElement.lang=lang;},[lang]);
  useEffect(()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches&&localStorage.getItem('at-reduced')===null)useApp.getState().set('reduced',true);
  },[]);
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{
      if(event.key!=='Escape'||event.defaultPrevented||document.querySelector('dialog[open]'))return;
      if(drawer)setDrawer(null);
      else useApp.getState().clearPart();
    };
    window.addEventListener('keydown',escape);
    return ()=>window.removeEventListener('keydown',escape);
  },[drawer]);
  return <div className="app-shell h-dvh grid overflow-hidden">
    <Toolbar left={()=>setDrawer(drawer==='system'?null:'system')} right={()=>setDrawer(drawer==='inspector'?null:'inspector')}/>
    <main className={'workspace grid min-h-0 '+(!sidebar?'hide-left ':'')+(!inspector?'hide-right ':'')+(timeline?'':'hide-timeline')}>
      {drawer&&<button className="drawer-scrim" aria-label={l('close')} onClick={()=>setDrawer(null)}/>}
      <div className={'col-left min-w-0 min-h-0 '+(drawer==='system'?'drawer-open':'')}><Sidebar mobileClose={()=>setDrawer(null)}/></div>
      <div className="col-center min-w-0 min-h-0 grid">
        <section className="stage min-h-0 flex flex-col" aria-label={l('workspace')}>
          <Modebar/>
          <Suspense fallback={<div className="viewport relative flex-1 min-h-0 isolate overflow-hidden lazy-viewport"><FlaskConical size={23}/>{l('scene')}</div>}><Viewport/></Suspense>
          <MobilePartActions open={()=>setDrawer('inspector')}/>
        </section>
        <Telemetry/>
      </div>
      <div className={'col-right min-w-0 min-h-0 '+(drawer==='inspector'?'drawer-open':'')}><Inspector mobileClose={()=>setDrawer(null)}/></div>
    </main>
    <Footer/>
  </div>;
}
