import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useApp } from '../app/store';
import { localized } from '../domain/config';
import { AMBIENT_SOURCE, channels, channelState, density, flowFor, hubId, lightFor, particleFilter, reports, sampleFlowFor, samplingOpen, type Node, type Simulation } from '../domain/simulation';
import { Board, Box, Cylinder, Motor, Part, Plate, Suspension, Tube, Valve, colors, type Point } from './Geometry';
import { partRoutes, routeStyles } from './routes';

type Hover=(name:string, owner:string, part:string)=>void;
export const hubAt:Point=[1.25,0,1.67];
export const pmAt:Point=[-2.22,0,1.55];
export const positions=(index:number,count:number):Point=> {
  const span=count===1?0:count<4?2.55:2.02;
  return [(index-(count-1)/2)*span,0,-.82];
};
export const clusterPosition=(index:number,total:number):Point=>{
  const columns=Math.ceil(Math.sqrt(total*1.7));
  return [((index%columns)-(columns-1)/2)*.72,0,(Math.floor(index/columns)-Math.ceil(total/columns)/2)*.75];
};

function Fasteners({wide=1,deep=.75,y=.19}:{wide?:number;deep?:number;y?:number}) {
  return <>{[-1,1].flatMap(x=>[-1,1].map(z=><group key={x+','+z} position={[x*wide,y,z*deep]}>
    <Cylinder r={.045} height={.018} color="#7f9392"/><Box p={[0,.011,0]} size={[.043,.004,.007]} color="#314746" />
  </group>))}</>;
}

export function BioNode({node,s,at,hover}:{node:Node;s:Simulation;at:Point;hover:Hover}) {
  const mode=useApp(a=>a.mode);
  const lang=useApp(a=>a.lang);
  const labels=useApp(a=>a.layer.labels);
  const dimension=useApp(a=>a.layer.dimensions);
  const particles=useApp(a=>a.layer.particles&&a.layer.biomass);
  const airflowLayer=useApp(a=>a.layer.airflow);
  const maintenance=useApp(a=>a.layer.maintenance);
  const water=useApp(a=>a.layer.water||a.mode==='biology');
  const selectedNode=useApp(a=>a.selectedNode===node.id);
  const selectedPart=useApp(a=>a.selectedNode===node.id?a.component:'');
  const compact=s.hardwareProfile!=='standard';
  const routes=partRoutes(node.id,selectedPart,s.hardwareProfile,node.blank);
  const inspectingHeadspace=useApp(a=>a.selectedNode===node.id&&a.component==='headspace');
  const alert=s.alerts.some(a=>a.nodeId===node.id&&!a.recovered&&a.severity!=='info');
  const section=mode==='section';
  const xray=mode==='xray'||mode==='electronics'||mode==='gas';
  const transparent=mode==='transparent'||xray;
  const radius=s.parts.vessel==='vessel-10'?.64:.53;
  const h=s.parts.vessel==='vessel-10'?1.58:1.45;
  const height=Math.max(.08,Math.min(h-.16,node.volume/(s.parts.vessel==='vessel-10'?8:5.5)*h));
  const emptyHeight=h-height;
  const flow=flowFor(s,node);
  const densityValue=density(node);
  const light=lightFor(s,node);
  const t=section?Math.PI*1.46:Math.PI*2;
  const item={owner:node.id,hover};
  const aeration=useMemo<Point[]>(()=>[[-.89,.28,.36],[-.76,.28,.25],[-.65,.43,.19],[-.52,.49,.08],[-.25,.27,.04],[0,.25,.04]],[]);
  const exhaust=useMemo<Point[]>(()=>[[.23,1.72,0],[.23,1.89,0],[.33,1.97,0],[.64,1.97,.18],[.75,1.94,.30]],[]);
  const airIn=useMemo<Point[]>(()=>[[-1.13,.32,.61],[-1.06,.32,.49],[-.93,.34,.43],[-.81,.29,.39]],[]);
  const loop=useMemo<Point[]>(()=>[[.43,.4,.05],[.82,.3,.18],[.88,.61,.34],[.75,.96,.37],[.54,1.03,.11]],[]);
  const cables=useMemo<Point[]>(()=>[[.82,.26,.58],[.78,.34,.55],[.70,.31,.14],[.75,.41,-.3],[.70,1.59,-.40]],[]);
  return <group position={at}>
    {routes.includes('aeration')&&[airIn,aeration,exhaust].map((points,i)=><Tube key={i} trace points={points} color={routeStyles.aeration.color} radius={.034}/>)}
    {routes.includes('supply')&&[airIn,aeration].map((points,i)=><Tube key={i} trace points={points} color={routeStyles.supply.color} radius={.034}/>)}
    {routes.includes('vent')&&<Tube trace points={exhaust} color={routeStyles.vent.color} radius={.034}/>}
    {routes.includes('power')&&<Tube trace points={cables} color={routeStyles.power.color} radius={.023}/>}
    <Part id="frame" {...item} offset={[0,-.32,0]}>
      <Plate width={2.18} depth={1.55} height={.13} p={[0,.075,.05]} color={selectedNode?'#bdcfcd':'#c2ceca'}/>
      <Plate width={2.10} depth={1.49} height={.045} p={[0,.16,.05]} color="#d9e2df"/>
      <Box p={[0,.105,.832]} size={[1.97,.094,.009]} color="#526766"/>
      <Box p={[0,.145,.84]} size={[1.97,.016,.009]} color={node.blank?'#d9b977':'#4fc0a8'}/>
      {[-1,1].flatMap(x=>[-1,1].map(z=><Box key={x+':'+z} p={[x*.91,.013,z*.62+.05]} size={[.19,.075,.17]} color="#5e6b70"/>))}
      <Fasteners wide={.99} deep={.63} y={.195}/>
    </Part>
    <Part id="vessel" {...item} offset={[0,.42,0]}>
      <Cylinder r={radius+.025} height={.10} p={[0,.25,0]} color="#9aacab"/>
      <Cylinder r={radius+.041} height={.041} p={[0,.302,0]} color="#507271"/>
      <Cylinder r={radius} height={h} p={[0,.28+h/2,0]} color={xray?'#afe4de':'#deede5'} opacity={transparent?.12:.27} open theta={t} pickable={false}/>
      <Cylinder r={radius} height={emptyHeight} p={[0,.28+h-emptyHeight/2,0]} opacity={0} open theta={t}/>
      <Cylinder r={radius+.019} height={.055} p={[0,.30+h,0]} color="#cddbd5" opacity={.93}/>
      <Box p={[-radius*.85,.32+h*.48,.32]} size={[.043,h*.75,.018]} color="#f6fffa" opacity={.62}/>
      {Array.from({length:9},(_,k)=><Box key={k} p={[radius*.5,.42+k*.12,radius*.87]} size={[k%3===0?.083:.045,.009,.012]} color="#dfede6" opacity={.8}/>)}
    </Part>
    <Part id="liquid" {...item} offset={[0,.20,0]}>
      <Cylinder r={radius-.044} height={height} p={[0,.289+height/2,0]}
        color={node.blank?'#c8caba':densityValue>.70?'#47865b':densityValue>.32?'#6eaa67':'#91ba79'}
        opacity={xray?.41:node.blank?.46:.76} theta={t}/>
      <Cylinder r={radius-.035} height={.023} p={[0,.292+height,0]} color={node.blank?'#dce5d0':'#bce1aa'} opacity={.73} theta={t}/>
      {particles&&<Suspension height={height} mass={densityValue} air={airflowLayer?flow:0} blank={node.blank}/>}
    </Part>
    <Part id="lid" {...item} p={[0,.36+h,0]} offset={[0,1.03,0]}>
      <Cylinder r={radius+.039} height={.079} color="#dfe6e3"/>
      <Cylinder r={radius-.072} height={.025} p={[0,.056,0]} color="#eff3ec"/>
      <Cylinder r={radius+.047} height={.021} p={[0,-.049,0]} color="#536e6b"/>
      {Array.from({length:10},(_,i)=><Cylinder key={i} r={.025} height={.024} color="#6e8582"
        p={[Math.cos(i*.628)*radius*.91,.059,Math.sin(i*.628)*radius*.91]}/>)}
      <Cylinder r={.079} height={.071} color={colors.dark} p={[-.08,.096,.18]}/>
      <Cylinder r={.041} height={.09} color={colors.metal} p={[.23,.09,0]}/>
      <Cylinder r={.041} height={.062} color={colors.orange} p={[-.17,.087,-.18]}/>
    </Part>
    {(xray||section||inspectingHeadspace)&&<Part id="headspace" {...item} p={[0,.34+(h+height)/2,0]}>
      <Cylinder r={radius-.10} height={Math.max(.04,h-height-.07)} opacity={.09} color="#dbf3f7" theta={t}/>
    </Part>}
    <Part id="pump" {...item} p={[-.77,.30,.40]} offset={[-.89,.06,.43]}>
      <group scale={s.parts.pump==='pump-high'?1.18:1}><Motor pump/></group>
    </Part>
    <Part id="flow" {...item} p={[-.73,.58,.01]} offset={[-.86,.40,.16]}>
      <Box size={[.17,.47,.15]} color="#546969"/>
      <Cylinder r={.041} height={.34} p={[0,0,.05]} color="#b4e3d5" opacity={.8}/>
      <Cylinder r={.024} height={.076} p={[0,-.11+Math.min(flow,.19),.055]} color="#f3f1d6"/>
    </Part>
    <Part id="intake" {...item} offset={[-.55,.11,0]}>
      <Tube points={airIn} color={compact?routeStyles.supply.color:'#799796'} radius={.037} flow={flow>0?{speed:flow*.33,count:6,color:colors.aqua}:undefined}/>
      <Cylinder p={[-1.13,.32,.61]} r={.083} height={.092} rotation={[Math.PI/2,0,0]} color="#a4b6b2"/>
    </Part>
    <Part id="diffuser" {...item}>
      <Tube points={aeration} color={compact?routeStyles.supply.color:'#5e9d98'} radius={.029} flow={flow>0?{speed:flow*.24,color:colors.mint,count:9}:undefined}/>
      <Cylinder p={[0,.27,.04]} r={.18} height={.045} color="#a9b7a6"/>
    </Part>
    <Part id="exhaust" {...item} offset={[.28,.37,0]}>
      <Tube points={exhaust} color={compact?routeStyles.vent.color:'#6d9593'} radius={.038} flow={flow>0?{speed:flow*.37,color:colors.aqua,count:7}:undefined}/>
      <Cylinder r={.060} height={.063} color="#77918c" p={[.75,1.94,.30]} rotation={[Math.PI/2,0,0]}/>
    </Part>
    <Part id="liquidPort" {...item} p={[-radius-.04,.52,.12]} offset={[-.42,.2,.2]}>
      <Cylinder r={.034} height={.2} rotation={[0,0,Math.PI/2]} color="#6b8f98"/><Cylinder r={.052} height={.05} p={[-.11,0,0]} rotation={[0,0,Math.PI/2]} color="#367692"/>
    </Part>
    <Part id="check" {...item} p={[-.58,.48,.17]} offset={[-.38,.28,0]}><Valve state={flow>0?'OPEN':'CLOSED'}/></Part>
    <Part id="led" {...item} offset={[.60,.24,-.50]}>
      <Box p={[-.49,1.1,-.57]} size={[.079,1.8,.083]} color="#6b7e7e"/>
      <Box p={[.49,1.1,-.57]} size={[.079,1.8,.083]} color="#6b7e7e"/>
      <Box p={[0,1.98,-.57]} size={[1.07,.087,.088]} color="#b6c4bf"/>
      {[-.42,.43].map(x=><group key={x} position={[x,1.03,-.5]}>
        <Box size={[.123,1.58,.10]} color="#dbe3d9"/>
        <Box p={[0,0,.058]} size={[.063,1.48,.018]} color={light>0?'#e8f5d5':'#a3ada1'} emissive={light>0?'#d9eec2':undefined}/>
        {Array.from({length:6},(_,i)=><Box key={i} p={[0,(i-2.5)*.223,.072]} size={[.033,.034,.007]} color={light>0?'#f2ffe8':'#7a9184'}/>)}
      </group>)}
    </Part>
    <Part id="temperature" {...item} p={[-.21,.97,.17]} offset={[-.11,.89,.11]}>
      <Cylinder r={.025} height={.97} color="#9aaca8"/><Cylinder r={.037} height={.17} color="#cbdbce" p={[0,-.40,0]}/>
    </Part>
    <Part id="level" {...item} p={[radius+.02,.92,.04]} offset={[.27,.65,.10]}>
      <Box color="#638c8b" size={[.08,.20,.07]}/>
    </Part>
    <Part id="lab" {...item} p={[-.12,1.79,.22]} offset={[-.33,.97,.18]}>
      <Cylinder r={.039} height={.21} color={s.parts.ph==='ph-analog'?colors.blue:'#a6bab0'}/><Cylinder r={.068} height={.045} color="#557472" p={[0,.11,0]}/>
    </Part>
    <Part id="ambient" {...item} p={[.72,1.40,-.25]} offset={[.49,.26,0]}><group scale={.45}><Board/></group></Part>
    <Part id="light" {...item} p={[-.39,1.37,-.37]} offset={[-.28,.40,-.18]}><Box size={[.14,.03,.10]} color="#679383"/></Part>
    <Part id="power" {...item} p={[.79,.31,.18]} offset={[.78,0,.38]}><Box size={[.26,.24,.44]} color="#354c4e"/></Part>
    <Part id="mcu" {...item} p={[.77,.41,.56]} offset={[.77,.30,.57]}>
      <Box size={[.46,.14,.36]} color="#526c6b" opacity={xray?.40:.94}/>
      <group position={[0,.09,0]} scale={.85}><Board color={s.parts.mcu==='esp32s3'?'#3a7d86':'#528277'}/></group>
      <Box size={[.037,.016,.059]} p={[.11,.123,.07]} color={node.active?colors.aqua:'#a6a78f'} emissive={node.active?colors.aqua:undefined}/>
    </Part>
    <Part id="buck" {...item} p={[.75,.25,-.24]} offset={[.81,.52,.13]}><group scale={.43}><Board color="#508d90"/></group></Part>
    <Part id="driver" {...item} p={[.79,.53,.34]} offset={[.81,.75,.44]}><group scale={.40}><Board color={s.parts.driver==='no-driver'?'#a56e55':'#466963'}/></group></Part>
    {s.parts.ph==='ph-analog'&&<Part id="adc" {...item} p={[.61,.48,.26]} offset={[.8,.56,.42]}><group scale={.31}><Board color="#6087a3"/></group></Part>}
    <Part id="wiring" {...item} offset={[.42,.14,-.22]}>
      <Tube points={cables} color={xray?'#aa734c':'#4a6462'} radius={.012}/>
      {xray&&<Tube points={cables.map(([x,y,z])=>[x+.03,y,z-.029])} color="#558ebc" radius={.011}/>}
    </Part>
    {water&&s.settings.recirculation>0&&<Tube points={loop} radius={.022} color="#478cc4" flow={{speed:s.settings.recirculation*.28,color:'#79baf0',count:9}}/>}
    {labels&&mode!=='isolated'&&<Html position={[0,2.24,0]} center zIndexRange={[8,1]}>
      <button className={'scene-label flex items-center gap-[5px] whitespace-nowrap px-1.5 py-[5px]'+(selectedNode?' scene-label-active':'')} onClick={()=>useApp.getState().focus(node.id,'overview')} aria-label={node.id}>
        <span className={'scene-led'+(node.blank?' control':alert?' warning':'')}/>{node.id}<span className="scene-label-role pl-[5px] ml-px">{node.blank?localized(lang,['ĐỐI CHỨNG','CONTROL']):localized(lang,['TẢO','ALGAE'])}</span>
      </button>
    </Html>}
    {(maintenance||mode==='maintenance')&&<Html position={[.7,1.05,.26]} center zIndexRange={[9,1]}><span className={'maint-marker '+(alert?'alert':'')}>!</span></Html>}
    {dimension&&reports(s,node,'water_level_sensor')&&<Html position={[-.54,1.14,.67]} center zIndexRange={[7,1]}><span className="dim-label px-1 py-px whitespace-nowrap">{node.volume.toFixed(2)} L</span></Html>}
  </group>;
}

export function Hub({s,hover,at=hubAt,index=0}:{s:Simulation;hover:Hover;at?:Point;index?:number}) {
  const id=hubId(index);
  const compact=s.hardwareProfile!=='standard';
  const selectedPart=useApp(a=>a.selectedNode===id?a.component:'');
  const routes=partRoutes(id,selectedPart,s.hardwareProfile);
  const layer=useApp(a=>a.layer.hub||(a.selectedNode===id&&a.component!=='hub'&&a.component!=='overview'));
  const labels=useApp(a=>a.layer.labels);
  const mode=useApp(a=>a.mode);
  const lang=useApp(a=>a.lang);
  const h=s.hubs[index];
  const valveOpen=h&&['PURGE','STABILIZE','SAMPLE'].includes(h.phase);
  const item={hover,owner:id};
  const gasLine=useMemo<Point[]>(()=>[[-.83,.35,-.10],[-.4,.35,-.10],[-.12,.40,-.11],[.12,.38,.02],[.40,.36,.15],[.77,.31,.16],[1.08,.30,.08]],[]);
  const cables=useMemo<Point[]>(()=>[[.78,.37,-.12],[.70,.44,-.29],[.56,.43,-.42],[.19,.40,-.45],[-.24,.33,-.46],[-.56,.34,-.32]],[]);
  const intake=useMemo<Point[]>(()=>[[-1.62,.96,-.95],[-1.62,.5,-.95],[-1.45,.28,-.72],[-1.05,.30,-.42],[-.79,.36,-.23]],[]);
  if(!layer||!h) return null;
  // One chamber serves every channel, so gas moves in the intake only while its own valve is open.
  const ambientOpen=channelState(s,index,AMBIENT_SOURCE)==='OPEN'&&sampleFlowFor(s)>0;
  const before=compact?gasLine.slice(0,4):gasLine,after=gasLine.slice(3);
  const opacity=mode==='xray'||mode==='section'||mode==='electronics'?.13:mode==='transparent'?.25:.48;
  return <group position={at}>
    {routes.includes('sample')&&<Tube trace points={before} color={routeStyles.sample.color} radius={.027}/>}
    {routes.includes('ambient')&&<Tube trace points={intake} color={routeStyles.ambient.color} radius={.027}/>}
    {routes.includes('post')&&<Tube trace points={after} color={routeStyles.post.color} radius={.027}/>}
    {routes.includes('power')&&<Tube trace points={cables} color={routeStyles.power.color} radius={.023}/>}
    <Part id="housing" {...item} offset={[0,-.23,0]}>
      <Plate width={2.30} depth={1.55} height={.15} p={[0,.10,0]} color="#9facad"/>
      <Box p={[0,.21,0]} size={[2.20,.13,1.40]} color="#314645"/>
      <Box p={[0,.23,.735]} size={[2.16,.13,.018]} color="#182d30"/>
      <Box p={[.56,.26,.749]} size={[.8,.022,.009]} color="#3eb69e" emissive="#258874"/>
      <Box p={[-.65,.248,.751]} size={[.57,.059,.017]} color="#58706e"/>
      {[-.87,-.81,-.75].map(x=><Box key={x} p={[x,.25,.765]} size={[.018,.022,.006]} color="#a4e1cd"/>)}
      <Fasteners wide={1.06} deep={.60} y={.28}/>
    </Part>
    <Part id="hubCover" {...item} p={[0,.74,0]} offset={[0,.81,0]}>
      {[-1,1].map(x=><Box key={x} p={[x*1.10,.035,0]} size={[.04,.032,1.40]} color="#93aea8"/>)}
      {[-1,1].map(z=><Box key={z} p={[0,.035,z*.704]} size={[2.22,.032,.04]} color="#93aea8"/>)}
      <Box color="#cde3dc" size={[2.16,.023,1.38]} p={[0,.04,0]} opacity={opacity*.70} pickable={false}/>
      {[-1,1].map(x=><Box key={x} p={[x*1.10,-.22,0]} size={[.025,.48,1.40]} color="#b4d3cd" opacity={opacity} pickable={false}/>)}
      {[-1,1].map(z=><Box key={z} p={[0,-.22,z*.704]} size={[2.22,.48,.02]} color="#c8ded9" opacity={opacity*.7} pickable={false}/>)}
    </Part>
    <Part id="valve" {...item} p={[-.79,.36,-.23]} offset={[-.59,.5,-.40]}>
      {channels(s,index).slice(0,5).map((c,i)=><group key={c.id} position={[i*.23,0,0]}><Valve state={channelState(s,index,c.source)}/></group>)}
    </Part>
    <Part id="ambientIntake" {...item} offset={[-.35,.2,-.2]}>
      <Tube points={intake} color={routeStyles.ambient.color} radius={.02} flow={ambientOpen?{speed:sampleFlowFor(s)*1.2,color:'#dcbcf0',count:14}:undefined}/>
      <Cylinder r={.075} r2={.045} height={.09} p={[-1.62,1.0,-.95]} color="#6f5688"/><Cylinder r={.022} height={.9} p={[-1.62,.5,-.99]} color="#7e8f94"/>
    </Part>
    <Part id="sensorFilter" {...item} offset={[-.2,.5,.1]}>
      <Tube points={before} color={routeStyles.sample.color} radius={.02} flow={compact&&valveOpen?{speed:sampleFlowFor(s)*1.5,color:ambientOpen?'#dcbcf0':'#ffe2a4',count:9}:undefined}/>
      <Cylinder r={.066} height={.13} rotation={[0,0,Math.PI/2]} p={[-.36,.36,-.10]} color="#d8dccb"/>
    </Part>
    <Part id="hubCO2" {...item} p={[-.10,.56,.12]} offset={[-.22,.74,.60]}>
      <group scale={.47}><Board color="#587a6d"/></group><Box size={[.11,.074,.10]} p={[0,.054,.01]} color="#cbd1c1"/>
    </Part>
    <Part id="hubTRH" {...item} p={[.18,.56,.12]} offset={[.24,.74,.60]}><group scale={.38}><Board color="#4d7391"/></group></Part>
    <Part id="buck" {...item} p={[.23,.39,-.41]} offset={[.15,.78,-.49]}><group scale={.4}><Board color="#508d90"/></group></Part>
    <Part id="trap" {...item} p={[-.73,.43,.25]} offset={[-.44,.60,.36]}>
      <Cylinder r={.113} height={.28} color="#cee7e2" opacity={.63}/>
      <Cylinder r={.125} height={.043} color="#7a9996" p={[0,.14,0]}/>
      <Cylinder r={.095} height={.09} color="#8cbfb8" p={[0,-.077,0]} opacity={.9}/>
    </Part>
    <Part id="chamber" {...item} p={[0,.41,-.11]} offset={[0,.61,.28]}>
      <Cylinder r={.13} height={.49} rotation={[0,0,Math.PI/2]} color={valveOpen?'#93d6c5':'#a3bbb7'} opacity={.64}/>
      {[-.247,.247].map(x=><Cylinder key={x} r={.143} height={.037} rotation={[0,0,Math.PI/2]} color="#5c857e" p={[x,0,0]}/>)}
    </Part>
    <Part id="co2in" {...item} p={[-.35,.54,.24]} offset={[-.44,.7,.60]}>
      <group scale={s.parts.co2==='mhz19'?.65:.47}><Board color="#587a6d"/></group>
      <Box size={[.11,.074,.10]} p={[0,.054,.01]} color="#cbd1c1"/>
    </Part>
    <Part id="co2out" {...item} p={[-.06,.54,.24]} offset={[-.02,.74,.60]}>
      <group scale={s.parts.co2==='mhz19'?.65:.47}><Board color="#587a6d"/></group>
      <Box size={[.11,.074,.10]} p={[0,.054,.01]} color="#cbd1c1"/>
    </Part>
    <Part id="o2" {...item} p={[.26,.42,.37]} offset={[.31,.71,.57]}><Cylinder r={.094} height={.13} color={s.parts.o2==='no-o2'?'#7f918c':'#d7c38a'} opacity={s.parts.o2==='no-o2'?.53:1}/></Part>
    <Part id="samplePump" {...item} p={[.78,.40,.31]} offset={[.70,.45,.48]}><group scale={.66}><Motor pump/></group></Part>
    <Part id="mcu" {...item} p={[.66,.42,-.32]} offset={[.79,.75,-.35]}><group scale={.72}><Board color="#577d68"/></group></Part>
    <Part id="mux" {...item} p={[.23,.39,-.41]} offset={[.15,.78,-.49]}><group scale={.46}><Board color={s.parts.mux==='no-mux'?'#ab7758':'#5a8089'}/></group></Part>
    <Part id="driver" {...item} p={[-.20,.32,-.43]} offset={[-.12,.58,-.61]}><group scale={.41}><Board color="#4a8b88"/></group></Part>
    <Part id="power" {...item} p={[.77,.29,-.12]} offset={[.68,.06,-.49]}><Box size={[.39,.14,.27]} color="#657478"/></Part>
    <Part id="wiring" {...item} offset={[.25,.24,-.24]}>
      <Tube points={cables} color="#526d6e" radius={.014}/>
    </Part>
    <Part id="flow" {...item} p={[.42,.48,.10]} offset={[.3,.62,.62]}><Cylinder r={.04} height={.24} color="#9ecbba" rotation={[0,0,Math.PI/2]}/></Part>
    <Part id="exhaust" {...item} offset={[.18,.2,.10]}>
      <Tube points={compact?after:gasLine} color={compact?routeStyles.post.color:valveOpen?'#ad945c':'#6a8c85'} radius={.02}
        flow={valveOpen?{speed:sampleFlowFor(s)*1.5,color:'#ffe2a4',count:14}:undefined}/>
    </Part>
    {labels&&mode!=='isolated'&&<Html position={[0,1.09,0]} center zIndexRange={[8,1]}>
      <button className="scene-label flex items-center gap-[5px] whitespace-nowrap px-1.5 py-[5px] scene-hub-label" onClick={()=>useApp.getState().focus(id,'hub')}>
        <span className={'scene-led '+(h.phase==='ERROR'?'warning':'')}/>{id}<span className="scene-label-role pl-[5px] ml-px">{localized(lang,['DÙNG CHUNG','SHARED'])}</span>
      </button>
    </Html>}
  </group>;
}
export function DryFilter({s,hover}:{s:Simulation;hover:Hover}) {
  const selectedPart=useApp(a=>a.selectedNode==='PM'?a.component:'');
  const labels=useApp(a=>a.layer.labels);
  const lang=useApp(a=>a.lang);
  const mode=useApp(a=>a.mode);
  const pm=particleFilter(s);
  const item={hover,owner:'PM'};
  const path=useMemo<Point[]>(()=>[[-1.28,.44,.12],[-.8,.44,.12],[-.47,.44,.12],[.2,.44,.12],[.88,.44,.12],[1.25,.44,.12]],[]);
  return <group position={pmAt}>
    {partRoutes('PM',selectedPart).includes('dry')&&<Tube trace points={path} color={routeStyles.dry.color} radius={.027}/>}
    <Part id="pm" {...item} offset={[0,-.18,0]}>
      <Plate width={2.52} depth={1.1} height={.12} p={[0,.07,0]} color="#aab7b6"/>
      <Box size={[2.4,.12,1.03]} color="#617676" p={[0,.19,0]}/>
      <Box size={[2.39,.033,1.01]} color="#a9bfbd" p={[0,.72,0]} opacity={s.pmEnabled?.45:.27} pickable={false}/>
      {[-1,1].map(s=><Box key={s} p={[0,.46,s*.5]} size={[2.40,.46,.028]} color="#a4bdb8" opacity={.5} pickable={false}/>)}
      <Fasteners wide={1.1} deep={.43} y={.247}/>
    </Part>
    <Part id="prefilter" {...item} p={[-.89,.46,0]} offset={[-.55,.31,.10]}>
      <Box size={[.098,.48,.83]} color="#708e8c"/>
      {Array.from({length:7},(_,i)=><Box key={i} size={[.019,.42,.021]} p={[-.058,0,(i-3)*.10]} color="#bac9c2"/>)}
    </Part>
    <Part id="filter" {...item} p={[-.26,.46,0]} offset={[-.24,.66,.39]}>
      <Box size={[.32,.51,.88]} color={s.parts.filter==='compact-hepa'?'#d2c290':'#e0ddc6'}/>
      {Array.from({length:12},(_,i)=><Box key={i} size={[.35,.40,.018]} p={[0,0,(i-5.5)*.064]} color={s.filterLoad>75?'#9b8a6a':'#c6c4a9'}/>)}
    </Part>
    <Part id="fan" {...item} p={[.56,.43,0]} offset={[.51,.54,.31]}>
      <group scale={1.44}><Motor/></group>
    </Part>
    <Part id="pmSensor" {...item} p={[.94,.37,.25]} offset={[.77,.37,.35]}><group scale={s.parts.pmSensor==='sps30'?.46:.34}><Board color="#516d84"/></group></Part>
    <Part id="exhaust" {...item}>
      <Tube points={path} color={s.pmEnabled?'#5a8987':'#758a88'} radius={.017}
        flow={pm.flow>0?{speed:pm.flow/65,color:'#90d7e4',count:17}:undefined}/>
    </Part>
    {labels&&mode!=='isolated'&&<Html position={[0,.99,0]} center zIndexRange={[8,1]}>
      <button className="scene-label flex items-center gap-[5px] whitespace-nowrap px-1.5 py-[5px] scene-pm-label" onClick={()=>useApp.getState().focus('PM','pm')}>
        <span className={'scene-led '+(s.pmEnabled?'':'idle')}/>PM / HEPA<span className="scene-label-role pl-[5px] ml-px">{s.pmEnabled?localized(lang,['ĐANG CHẠY','ON']):localized(lang,['TÙY CHỌN','OPTION'])}</span>
      </button>
    </Html>}
  </group>;
}
export function Branch({s,n,at,hub,hover}:{s:Simulation;n:Node;at:Point;hub:Point;hover:Hover}) {
  const selectedPart=useApp(a=>a.selectedNode===n.id?a.component:'');
  const index=s.nodes.indexOf(n);
  const offset=(index%5)*.063;
  const color=samplingOpen(s,n)?'#bf9b54':'#879c96';
  const points=useMemo<Point[]>(()=>[
    [at[0]+.62,at[1]+1.95,at[2]+.18],[at[0]+.74,at[1]+1.77,at[2]+.28],
    [at[0]+.84,at[1]+.30,at[2]+.38],[at[0]+.85,.17,at[2]+.65+offset],
    [(at[0]+hub[0])*.50,.155,hub[2]-.87+offset],[hub[0]-.87+offset,.34,hub[2]-.47],
  ],[at,hub,offset]);
  return <>
    <Part id="sampleLine" owner={n.id} hover={hover}><Tube points={points} color={color} radius={.018}
      flow={samplingOpen(s,n)?{speed:sampleFlowFor(s)*.84,color:'#f5cf83',count:20}:undefined}/></Part>
    {partRoutes(n.id,selectedPart,s.hardwareProfile,n.blank).includes('sample')&&<Tube trace points={points} color={routeStyles.sample.color} radius={.028}/>}
  </>;
}
/** LED and pump drive of a Control vessel that has no controller of its own. */
export function ControlLink({n,at,hub,hover}:{n:Node;at:Point;hub:Point;hover:Hover}) {
  const selectedPart=useApp(a=>a.selectedNode===n.id?a.component:'');
  const hubPart=useApp(a=>a.selectedNode===hubId(n.hub)?a.component:'');
  const traced=partRoutes(n.id,selectedPart,'costOptimized',true).includes('drive')||partRoutes(hubId(n.hub),hubPart,'costOptimized').includes('drive');
  const points=useMemo<Point[]>(()=>[
    [hub[0]+.66,.42,hub[2]-.32],[hub[0]+.72,.24,hub[2]-.95],[(hub[0]+at[0])/2+.75,.13,(hub[2]+at[2])/2],[at[0]+.95,.2,at[2]+.62],[at[0]+.79,.53,at[2]+.34],[at[0]+.70,1.2,at[2]-.40],
  ],[at,hub]);
  return <>
    <Part id="controlLink" owner={n.id} hover={hover}><Tube points={points} color={routeStyles.drive.color} radius={.014}/></Part>
    {traced&&<Tube trace points={points} color={routeStyles.drive.color} radius={.024}/>}
  </>;
}
