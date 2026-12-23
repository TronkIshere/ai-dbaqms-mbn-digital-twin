import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { Color, InstancedMesh, Object3D, Vector3 } from 'three';
import type { OrbitControls as Controls } from 'three-stdlib';
import { Box as BoxIcon, LocateFixed, Radio, SlidersHorizontal, Waves } from 'lucide-react';
import { useApp } from '../app/store';
import { localized } from '../domain/config';
import { reportedAmbient } from '../domain/observations';
import { ambientPM, AMBIENT_SOURCE, channels, channelState, density, flowFor, hubId, power, profileOf, reports, samplingOpen, type Simulation } from '../domain/simulation';
import { BioNode, Branch, ControlLink, DryFilter, Hub, clusterPosition, hubAt, pmAt, positions } from './Assemblies';
import { Plate, type Point } from './Geometry';
import { partDescription, parts } from './parts';
import { partRoutes, routeStyles } from './routes';
import { fixed, useLabels } from '../app/ui';

function canGL() {
  if(new URLSearchParams(location.search).has('2d')) return false;
  try {
    const cn=document.createElement('canvas');
    const gl=cn.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {return false;}
}
class SceneBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}
const extraHub=(index:number):Point=>index===0?hubAt:[(index%4)*.63-1.2,0,2.3+Math.floor(index/4)*1.35];
function CameraRig({count}: {count:number}) {
  const c=useRef<Controls>(null);
  const ortho=useApp(s=>s.ortho);
  const rotate=useApp(s=>s.rotate);
  const reduced=useApp(s=>s.reduced);
  const command=useApp(s=>s.camera);
  const revision=useApp(s=>s.cameraRevision);
  const mode=useApp(s=>s.mode);
  const isolatedSelection=useApp(s=>s.mode==='isolated'?s.selectedNode:null);
  const camera=useThree(s=>s.camera);
  const getScene=useThree(s=>s.get);
  useEffect(()=>{
    const controls=c.current;
    if(!controls||controls.object!==camera) return;
    const app=useApp.getState();
    // Selection can reopen the inspector. Frame with the latest values only on camera changes.
    const selection=isolatedSelection??app.selectedNode;
    const {size}=getScene();
    const span=count>5?15:count>3?13.8:12;
    const zoom=Math.min(size.width/(count>5?11.8:9.6),size.height/(count>5?7.4:5.5));
    const focused=command==='focus'||mode==='isolated';
    const index=app.sim.nodes.findIndex(n=>n.id===selection);
    const at= selection==='PM'?pmAt:selection.startsWith('HUB')?extraHub(Number(selection.slice(4))-1):
      count>5?clusterPosition(Math.max(0,index),count):positions(Math.max(0,index),count);
    const center=new Vector3(focused?at[0]:0,focused?.84:mode==='exploded'?1.24:.72,focused?at[2]:.40);
    const presentation=mode==='exploded'?1.2:1;
    const d=focused?3.85:(span*(size.width<520?1.25:1))*presentation;
    const offsets:Record<string,Point>={iso:[d*.47,d*.43,d*.74],front:[0,d*.14,d],rear:[0,d*.14,-d],
      top:[0,d,.025],side:[d,d*.18,0],focus:[d*.60,d*.40,d*.78],fit:[d*.45,d*.47,d*.78]};
    const vector=offsets[command]??offsets.iso;
    controls.target.copy(center);
    camera.position.set(center.x+vector[0],center.y+vector[1],center.z+vector[2]);
    camera.zoom='isOrthographicCamera' in camera?(focused?zoom*1.8:zoom/presentation):1;
    camera.updateProjectionMatrix();controls.update();
  },[camera,command,revision,mode,count,isolatedSelection,getScene]);
  return <>
    {ortho?<OrthographicCamera makeDefault position={[5,5,9]} near={.05} far={130}/>:<PerspectiveCamera makeDefault position={[5,5,9]} fov={40} near={.1} far={130}/>}
    <OrbitControls ref={c} autoRotate={rotate&&!reduced} autoRotateSpeed={.63} enableDamping={!reduced}
      minDistance={2.3} maxDistance={39} minZoom={25} maxZoom={320} maxPolarAngle={Math.PI*.495}/>
  </>;
}
function Cluster({sim}: {sim:Simulation}) {
  const ref=useRef<InstancedMesh>(null);
  const temp=useMemo(()=>new Object3D(),[]);
  const selected=useApp(s=>s.selectedNode);
  useEffect(()=>{
    if(!ref.current)return;
    sim.nodes.forEach((n,i)=>{
      const at=clusterPosition(i,sim.nodes.length);
      temp.position.set(at[0],n.id===selected?-.5:.29,at[2]);temp.updateMatrix();
      ref.current?.setMatrixAt(i,temp.matrix);
      const status=!n.active?'#92a3a2':n.blank?'#d0b87f':sim.alerts.some(a=>!a.recovered&&a.nodeId===n.id&&a.severity==='critical')?'#c97b66':'#609b87';
      ref.current?.setColorAt(i,new Color(status));
    });
    ref.current.instanceMatrix.needsUpdate=true;
    if(ref.current.instanceColor) ref.current.instanceColor.needsUpdate=true;
    ref.current.computeBoundingSphere();
  },[sim.nodes,sim.alerts,selected,temp]);
  return <instancedMesh ref={ref} args={[undefined,undefined,sim.nodes.length]} onClick={e=>{
    e.stopPropagation();
    if(e.instanceId!==undefined) useApp.getState().focus(sim.nodes[e.instanceId].id,'overview');
  }}><cylinderGeometry args={[.20,.235,.56,14]}/><meshStandardMaterial color="#ffffff" roughness={.52}/></instancedMesh>;
}
function System({sim,hover}:{sim:Simulation;hover:(name:string,owner:string,part:string)=>void}) {
  const grid=useApp(s=>s.layer.grid);
  const mode=useApp(s=>s.mode);
  const quality=useApp(s=>s.quality);
  const shadows=useApp(s=>s.shadows)&&quality!=='low';
  const selected=useApp(s=>s.selectedNode);
  const component=useApp(s=>s.component);
  const showSupport=useApp(s=>s.layer.support);
  const total=sim.nodes.length;
  const positionsList=useMemo(()=>Array.from({length:total},(_,i)=>positions(i,total)),[total]);
  const big=sim.nodes.length>5;
  const si=Math.max(0,sim.nodes.findIndex(n=>n.id===selected));
  const detailed=big?[sim.nodes[si]]:sim.nodes;
  const only=mode==='isolated';
  const branches=!big&&!only&&mode!=='exploded'?sim.nodes:
    partRoutes(selected,component,sim.hardwareProfile).includes('sample')?sim.nodes.filter(n=>n.id===selected):[];
  return <>
    <color attach="background" args={['#eaf0f1']}/>
    <hemisphereLight args={['#f4ffff','#8da4a4',2.32]}/>
    <directionalLight position={[-4,9,5]} intensity={2.15} castShadow={shadows}
      shadow-mapSize-width={quality==='high'?2048:1024} shadow-mapSize-height={quality==='high'?2048:1024}
      shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-normalBias={.035}/>
    <directionalLight position={[6,3,-5]} intensity={.50} color="#dafff2"/>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.087,0]} receiveShadow><planeGeometry args={[220,220]}/><meshStandardMaterial color="#e2eaeb" roughness={1}/></mesh>
    {grid&&<Grid position={[0,-.077,0]} cellSize={.45} cellThickness={.68} cellColor="#9cafb6" sectionSize={2.25} sectionThickness={1} sectionColor="#8dabad" fadeDistance={26} fadeStrength={1.7} infiniteGrid/>}
    {showSupport&&!only&&<Plate width={big?Math.min(12,Math.ceil(Math.sqrt(sim.nodes.length*1.7))*.79):Math.max(5.8,sim.nodes.length*2.09+.9)}
      depth={big?Math.ceil(Math.sqrt(sim.nodes.length)*.8)*.85+1:4.48} height={.095} p={[0,-.036,big?-.2:.24]} color="#bcc9ce"/>}
    {big&&!only&&<Cluster sim={sim}/>}
    {detailed.map(n=>{
      if(only&&selected!==n.id) return null;
      const i=sim.nodes.indexOf(n);
      const at=big?clusterPosition(i,sim.nodes.length):positionsList[i];
      return <BioNode key={n.id} node={n} at={at} s={sim} hover={hover}/>;
    })}
    {branches.map(n=>{
      const i=sim.nodes.indexOf(n);
      return <Branch key={n.id} n={n} s={sim} at={big?clusterPosition(i,total):positionsList[i]} hub={extraHub(n.hub)} hover={hover}/>;
    })}
    {profileOf(sim).controlDriver==='hub'&&!only&&mode!=='exploded'&&sim.nodes.filter(n=>n.blank).map(n=>
      <ControlLink key={n.id} n={n} at={positionsList[sim.nodes.indexOf(n)]} hub={extraHub(n.hub)} hover={hover}/>)}
    {sim.hubs.map((_,i)=>{
      const chosen=selected===hubId(i);
      return (chosen||(!only&&i<(big?1:5)))?<Hub key={i} s={sim} hover={hover} index={i} at={extraHub(i)}/>:null;
    })}
    {profileOf(sim).parts.pm.length>0&&(!only||selected==='PM')&&(!big||sim.pmEnabled||selected==='PM')&&<DryFilter s={sim} hover={hover}/>}
    {mode==='electronics'&&<gridHelper position={[0,-.04,.2]} args={[10,20,'#6f9c96','#9eaaa8']}/>}
    <CameraRig count={sim.nodes.length}/>
  </>;
}
function Diagram({sim}: {sim:Simulation}) {
  const l=useLabels();
  const focus=useApp(s=>s.focus);
  const layer=useApp(s=>s.layer);
  const mode=useApp(s=>s.mode);
  const explosion=useApp(s=>s.explosion);
  const lang=useApp(s=>s.lang);
  const compact=profileOf(sim).sampling.ambientChannel;
  return <div className={'diagram '+(mode==='xray'?'diagram-xray':'')} data-testid="diagram">
    <div className="diagram-title"><BoxIcon size={16}/>{l('fallback')}</div>
    <div className="diagram-grid flex justify-center flex-wrap gap-[9px] max-w-187.5 overflow-auto p-[5px] min-h-10" style={{gap:10+explosion*10}}>
      {layer.containers&&sim.nodes.slice(0,sim.nodes.length>10?100:8).map(n=><button key={n.id} className={'diagram-node grid place-items-center gap-[3px] min-w-18 min-h-[73px] p-[5px] '+(n.blank?'control':'')}
        aria-label={n.id} onClick={()=>focus(n.id,'overview')} style={{transform:'translateY('+(-explosion*((Number(n.id.slice(3))%3)*8))+'px)'}}>
        <span><Waves size={20}/></span><b>{n.id}</b><small>{n.blank?l('blank'):compact?l('algae'):flowFor(sim,n).toFixed(2)+' L/min'}</small>
        {layer.sampling&&<small>{samplingOpen(sim,n)?l('sampleOpen'):l('sampleClosed')}</small>}
      </button>)}
    </div>
    {compact&&layer.hub&&<div className="diagram-grid flex justify-center flex-wrap gap-[9px] p-[5px]" data-testid="diagram-channels">{channels(sim,0).map(c=><span key={c.id}><b>{c.id}</b> {c.source===AMBIENT_SOURCE?localized(lang,['Môi trường','Ambient']):c.source} · {channelState(sim,0,c.source)}</span>)}</div>}
    {compact&&layer.wiring&&<small>{localized(lang,routeStyles.drive.label)}</small>}
    {layer.hub&&<button className="diagram-hub px-2.5 py-[7px]" onClick={()=>focus('HUB-01','hub')}><Radio size={18}/> HUB-01 · {sim.hubs[0].phase}</button>}
  </div>;
}

export function Viewport() {
  const sim=useApp(s=>s.sim);
  const mode=useApp(s=>s.mode);
  const lang=useApp(s=>s.lang);
  const quality=useApp(s=>s.quality);
  const shadows=useApp(s=>s.shadows);
  const frame=useApp(s=>s.frame);
  const go=useApp(s=>s.go);
  const l=useLabels();
  const [gl]=useState(canGL);
  const [hover,setHover]=useState({name:'',owner:'',part:''});
  const move=useCallback((name:string,owner:string,part:string)=>setHover({name,owner,part}),[]);
  const node=sim.nodes.find(n=>n.id===hover.owner);
  const detail=parts[hover.part];
  const profile=profileOf(sim);
  const cultures=sim.nodes.filter(n=>!n.blank).length;
  const q=quality==='low'?1:quality==='high'?1.75:1.35;
  return <div className="viewport relative flex-1 min-h-0 isolate overflow-hidden" aria-label={l('scene')} tabIndex={0} onKeyDown={event=>{
    if(event.target!==event.currentTarget) return;
    if(event.key==='0'){frame('fit');event.preventDefault();}
    if(event.key==='1'){frame('front');event.preventDefault();}
    if(event.key==='2'){frame('top');event.preventDefault();}
    if(event.key==='3'){frame('side');event.preventDefault();}
  }}>
    <div className="scene-render absolute inset-0">
      {gl?<SceneBoundary fallback={<Diagram sim={sim}/>}>
        <Canvas aria-label={l('scene')} shadows={shadows} dpr={[1,q]} gl={{antialias:quality!=='low',alpha:false,powerPreference:'high-performance'}} data-testid="webgl">
          <Suspense fallback={null}><System sim={sim} hover={move}/></Suspense>
        </Canvas>
      </SceneBoundary>:<Diagram sim={sim}/>}
    </div>
    <div className="viewport-title absolute left-[17px] top-4.5 pointer-events-none">
      <div className="scene-kicker uppercase flex items-center gap-1.5"><span className="status-dot" />{l('liveModel')}</div>
      <h2>{l('assemblyTitle')}</h2>
      <p>{profile.layout?<>{localized(lang,profile.label)}: {cultures} Bio-Node <span> / </span> 1 Control Node</>:<>{sim.nodes.length} Bio-Node{sim.nodes.length===1?'':'s'}</>} <span> / </span> {sim.hubs.length} Measurement Hub{sim.hubs.length===1?'':'s'}</p>
    </div>
    <div className="view-indicator absolute top-[17px] right-[13px] flex gap-1.5 items-center px-[7px] py-[5px] pointer-events-none"><BoxIcon size={14}/>{l(mode)}</div>
    <div className="view-presets absolute right-[13px] top-[57px] grid gap-[3px] p-[3px]">
      <button title={l('fit')} aria-label={l('fit')} onClick={()=>frame('fit')}><LocateFixed size={17}/></button>
      <button title={l('iso')} aria-label={l('iso')} onClick={()=>frame('iso')}><BoxIcon size={17}/></button>
      <button title={l('xray')} aria-label={l('xray')} aria-pressed={mode==='xray'} onClick={()=>go(mode==='xray'?'assembled':'xray')}><SlidersHorizontal size={16}/></button>
    </div>
    <div className="scene-hud">
      {profile.sampling.ambientChannel?(['supply','vent','sample','ambient','post','drive'] as const).map(r=><div key={r}><span className="legend-line w-3.5 h-0.5" style={{background:routeStyles[r].color}}/>{localized(lang,routeStyles[r].label)}</div>):<>
        <div><span className="legend-line w-3.5 h-0.5 intake"/>{l('legendAir')}</div>
        <div><span className="legend-line w-3.5 h-0.5 gas"/>{l('legendGas')}</div>
      </>}
      <div><span className="legend-line w-3.5 h-0.5 liquid"/>{l('legendLiquid')}</div>
    </div>
    <div className="hud-values">
      <span>CO₂ <b>{fixed(reportedAmbient(sim),0)}</b> ppm</span>
      {profile.parts.pm.length>0&&<span>PM₂.₅ <b>{ambientPM(sim).toFixed(0)}</b> µg/m³</span>}
      {!profile.layout&&<span><b>{power(sim).toFixed(1)}</b> W</span>}
    </div>
    {hover.name&&detail&&<div className="hover-detail absolute bottom-12 left-3.5 max-w-[min(238px,70%)] px-2.5 py-[9px] pointer-events-none"><b>{hover.name}</b><small>{hover.owner} {node?'· '+(node.blank?l('blank'):reports(sim,node,'culture_model')?density(node).toFixed(2)+' g/L':l('algae')):''}</small><p>{localized(lang,partDescription(hover.part,sim.hardwareProfile,hover.owner)??detail.description)}</p></div>}
  </div>;
}
