import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Box3, BoxHelper, BufferAttribute, Color, Curve, CatmullRomCurve3, Group, InstancedMesh, Object3D, TubeGeometry, Vector3, MathUtils } from 'three';
import { useApp } from '../app/store';
import { localized } from '../domain/config';
import { installedParts, parts } from './parts';

export type Point=[number,number,number];
export const colors={cream:'#d9e1df',metal:'#7e8f94',steel:'#516669',dark:'#223539',sage:'#a3bba2',green:'#2aaf8e',aqua:'#26c9a7',mint:'#a9f0db',orange:'#e0a34d',blue:'#367692',gold:'#c39f59'};
export const v3=(p:Point)=>new Vector3(...p);
const passThrough=()=>undefined;
export function Box({p=[0,0,0],size,color=colors.cream,metal=.24,opacity=1,rotation,emissive,pickable=true}:{
  p?:Point;size:Point;color?:string;metal?:number;opacity?:number;rotation?:Point;emissive?:string;pickable?:boolean;
}) {
  return <mesh position={p} rotation={rotation} castShadow={opacity>.93} receiveShadow {...(pickable?{}:{raycast:passThrough})}>
    <boxGeometry args={size}/><meshStandardMaterial color={color} metalness={metal} roughness={.56} transparent={opacity<1} opacity={opacity} emissive={emissive} emissiveIntensity={emissive ? .48 : 0}/>
  </mesh>;
}
export function Cylinder({p=[0,0,0],r,r2=r,height,color=colors.cream,opacity=1,rotation,open=false,theta=2*Math.PI,pickable=true}:{
  p?:Point;r:number;r2?:number;height:number;color?:string;opacity?:number;rotation?:Point;open?:boolean;theta?:number;pickable?:boolean;
}) {
  return <mesh position={p} rotation={rotation} castShadow={opacity>.93} receiveShadow {...(pickable?{}:{raycast:passThrough})}>
    <cylinderGeometry args={[r,r2,height,48,1,open,.44,theta]}/>
    <meshStandardMaterial color={color} metalness={.18} roughness={.45} transparent={opacity<1} opacity={opacity} side={2} depthWrite={opacity>.8}/>
  </mesh>;
}
export function Plate({width=2,depth=1.55,height=.08,color=colors.cream,p=[0,0,0]}:{width?:number;depth?:number;height?:number;color?:string;p?:Point}) {
  return <group position={p}>
    <Box size={[width-.11,height,depth]} color={color}/>
    <Box size={[width,height,depth-.11]} color={color}/>
    {[-1,1].flatMap(x=>[-1,1].map(z=><Cylinder key={x+','+z} r={.055} height={height} p={[x*(width/2-.055),0,z*(depth/2-.055)]} color={color}/>))}
  </group>;
}
export function Board({color='#376e66',size=[.43,.055,.30]}:{color?:string;size?:Point}) {
  const [x,y,z]=size;
  return <group>
    <Box size={size} color={color}/>
    <Box size={[x*.36,.042,z*.35]} color='#283136' p={[0,y*.8,0]}/>
    {[-1,1].flatMap(side=>Array.from({length:7},(_,i)=><Box key={side+':'+i} size={[.014,.023,.04]} color={colors.gold} p={[(i-3)*x/10,y*.6,side*z*.43]}/>))}
    <Box size={[x*.18,.05,z*.48]} color='#aebfc5' p={[x*.37,y*.6,z*.05]}/>
    <Box size={[x*.21,.025,z*.45]} color='#162f32' p={[-x*.34,y*.6,-z*.12]}/>
  </group>;
}
export function Motor({color=colors.dark,pump=false}:{color?:string;pump?:boolean}) {
  return <group>
    <Box color={color} size={[.35,.22,.32]}/>
    <Cylinder r={.154} height={.075} color='#364a4a' rotation={[Math.PI/2,0,0]} p={[0,0,.18]}/>
    <Cylinder r={.103} height={.080} color='#9caca8' rotation={[Math.PI/2,0,0]} p={[0,0,.19]}/>
    <Box color='#152226' size={[.39,.045,.26]} p={[0,-.13,0]}/>
    {Array.from({length:6},(_,i)=><Box key={i} color='#526765' size={[.018,.033,.30]} p={[(i-2.5)*.049,.113,0]}/>)}
    {[-1,1].map(x=><Cylinder key={x} r={pump?.041:.026} height={.12} color={colors.metal} rotation={[0,0,Math.PI/2]} p={[x*.2,0,0]}/>)}
  </group>;
}
export function Valve({state='CLOSED'}:{state?:string}) {
  const on=state==='OPEN';
  const stem=useRef<Group>(null);
  const lift=on?.085:state==='OPENING'||state==='CLOSING'?.041:0;
  const color=state==='STUCK'||state==='FAILED'?'#d86d4d':on?colors.green:lift>0?colors.orange:colors.dark;
  useFrame((_,dt)=>{
    if(stem.current) stem.current.position.y=MathUtils.damp(stem.current.position.y,lift,12,dt);
  });
  return <group>
    <Box color={colors.metal} size={[.20,.10,.14]}/>
    <Cylinder r={.065} height={.23} color={colors.steel} rotation={[0,0,Math.PI/2]}/>
    <group ref={stem}>
      <Box color={color} p={[0,.115,0]} size={[.15,.13,.13]}/>
      <Cylinder r={.024} height={.04} p={[0,.20,0]} color={on?colors.mint:'#cba569'}/>
    </group>
  </group>;
}
type FlowSpec={speed:number;color:string;count?:number;size?:number};
export function Tube({points,color=colors.steel,radius=.019,flow,opacity=1,trace=false}:{points:Point[];color?:string;radius?:number;flow?:FlowSpec;opacity?:number;trace?:boolean}) {
  const path=useMemo(()=>new CatmullRomCurve3(points.map(v3),false,'centripetal'),[points]);
  const tube=useMemo(()=>new TubeGeometry(path,56,radius,7,false),[path,radius]);
  useLayoutEffect(()=>()=>tube.dispose(),[tube]);
  if(trace)return <mesh geometry={tube} raycast={passThrough} renderOrder={3}>
    <meshBasicMaterial color={color} depthTest={false} depthWrite={false} transparent opacity={.88}/>
  </mesh>;
  return <group>
    <mesh geometry={tube}><meshStandardMaterial color={color} roughness={.48} opacity={opacity} transparent={opacity<1} depthWrite={opacity>.85}/></mesh>
    {flow&&flow.speed>0&&<Flow path={path} {...flow}/>}
  </group>;
}
export function Flow({path,speed,color,count=12,size=.03}:{path:Curve<Vector3>;speed:number;color:string;count?:number;size?:number}) {
  const ref=useRef<InstancedMesh>(null);
  const tmp=useMemo(()=>new Object3D(),[]);
  const time=useRef(0);
  useFrame((_,dt)=>{
    if(!ref.current) return;
    if(useApp.getState().running&&!useApp.getState().reduced) time.current+=Math.min(.05,dt)*Math.min(2.1,speed);
    for(let i=0;i<count;i++){
      path.getPoint((i/count+time.current)%1,tmp.position);
      tmp.updateMatrix();ref.current.setMatrixAt(i,tmp.matrix);
    }
    ref.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={ref} args={[undefined,undefined,count]} frustumCulled={false}>
    <sphereGeometry args={[size,7,5]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.65} roughness={.6}/>
  </instancedMesh>;
}
export function Suspension({height,mass,air,blank}:{height:number;mass:number;air:number;blank:boolean}) {
  const ref=useRef<InstancedMesh>(null);
  const low=useApp(s=>s.quality==='low'||s.reduced);
  const count=low?22:58;
  const base=useMemo(()=>Array.from({length:58},(_,i)=>[Math.sin(i*13.19)*.405,(i*31%59)/59,Math.cos(i*9.77)*.405, .52+(i*9%11)/12]),[]);
  const obj=useMemo(()=>new Object3D(),[]);
  const bubbleColor=useMemo(()=>new Color('#bceee0'),[]);
  const algaeColor=useMemo(()=>new Color('#55986c'),[]);
  const time=useRef(0);
  useLayoutEffect(()=>{
    for(let i=0;i<count;i++) ref.current?.setColorAt(i,i%3===0?bubbleColor:algaeColor);
    if(ref.current?.instanceColor) ref.current.instanceColor.needsUpdate=true;
  },[count,bubbleColor,algaeColor]);
  useFrame((_,dt)=>{
    const settings=useApp.getState();
    if(!ref.current) return;
    if(settings.running&&!settings.reduced) time.current+=dt;
    for(let i=0;i<count;i++){
      const [x,y,z,k]=base[i];
      const bubble=i%3===0;
      const phase=bubble&&air>0?(y+time.current*air*.35*k)%1:y;
      obj.position.set(x*(bubble?.57:1)+(air>0?Math.sin(time.current*k+i)*.037:0),.26+height*phase,z*(bubble?.57:1));
      obj.scale.setScalar(bubble?(air>0?.53*(1+phase):0):(blank?0:.55+mass*.32));
      obj.updateMatrix();ref.current.setMatrixAt(i,obj.matrix);
    }
    ref.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={ref} args={[undefined,undefined,count]} frustumCulled={false}>
    <sphereGeometry args={[.020,7,5]}/><meshStandardMaterial transparent opacity={.61} roughness={.35}/>
  </instancedMesh>;
}
type Hover=(name:string, owner:string, part:string)=>void;
// The vessel wall and medium need separate paths to clear adjacent geometry.
const pullPaths:Partial<Record<string,Point>>={
  frame:[0,.16,.96],vessel:[0,.27,1.04],liquid:[0,.60,1.08],lid:[0,.83,.18],
  headspace:[0,.54,.76],housing:[0,.21,1.20],hubCover:[0,.32,1.18],sampleLine:[0,.51,0],
};
function inspectionPath(id:string,p:Point,offset:Point):Point {
  return pullPaths[id]??[offset[0]*.64+p[0]*.18,.35+Math.max(0,offset[1])*.31,.24+offset[2]*.55];
}
export function Part({id,owner,p=[0,0,0],offset=[0,0,0],children,hover}:{id:string;owner:string;p?:Point;offset?:Point;children:ReactNode;hover:Hover}) {
  const ref=useRef<Group>(null);
  const content=useRef<Group>(null);
  const marker=useRef<Group>(null);
  const outline=useRef<BoxHelper|null>(null);
  const connector=useRef<BufferAttribute>(null);
  const points=useMemo(()=>new Float32Array(6),[]);
  const center=useMemo(()=>new Vector3(),[]);
  const scene=useThree(s=>s.scene);
  const visible=useApp(s=>s.layer[parts[id]?.layer??'support']);
  const fitted=useApp(s=>id==='pm'||installedParts(s.sim,owner).includes(id));
  const selected=useApp(s=>s.selectedNode===owner&&s.component===id);
  const mode=useApp(s=>s.mode);
  const lang=useApp(s=>s.lang);
  const overview=useApp(s=>s.selectedNode===owner&&['overview','hub','pm'].includes(s.component));
  const inspected=selected&&!overview;
  const name=localized(lang,parts[id]?.name??[id,id]);
  const path=inspectionPath(id,p,offset);
  const reset=()=>{
    const helper=outline.current;
    if(helper){scene.remove(helper);helper.dispose();outline.current=null;}
  };
  useLayoutEffect(()=>()=>{
    const helper=outline.current;
    if(helper){scene.remove(helper);helper.dispose();outline.current=null;}
  },[scene,mode,visible]);
  useLayoutEffect(()=>{
    if(!inspected||!ref.current||!content.current||!marker.current) return;
    ref.current.updateWorldMatrix(true,true);
    const bounds=new Box3().setFromObject(content.current);
    if(bounds.isEmpty()) return;
    ref.current.worldToLocal(bounds.getCenter(center));
    marker.current.position.copy(center);
  },[center,inspected,visible]);
  useFrame((_,dt)=>{
    const s=useApp.getState();
    const ex=s.mode==='exploded'?s.explosion:0;
    if(ref.current) {
      const x=p[0]+offset[0]*ex,y=p[1]+offset[1]*ex,z=p[2]+offset[2]*ex;
      const pull=inspected?1-ex*.3:0;
      const movement=s.reduced?1:1-Math.exp(-Math.min(dt,.08)*11);
      ref.current.position.set(
        MathUtils.lerp(ref.current.position.x,x+path[0]*pull,movement),
        MathUtils.lerp(ref.current.position.y,y+path[1]*pull,movement),
        MathUtils.lerp(ref.current.position.z,z+path[2]*pull,movement),
      );
      if(connector.current) {
        const at=ref.current.position;
        connector.current.setXYZ(0,center.x+x-at.x,center.y+y-at.y,center.z+z-at.z);
        connector.current.setXYZ(1,center.x,center.y,center.z);
        connector.current.needsUpdate=true;
      }
      outline.current?.update();
    }
  });
  if(!fitted||(!visible&&!inspected)||(mode==='isolated'&&!selected&&!overview)) return null;
  const activate=(event:ThreeEvent<MouseEvent>)=>{
    if(event.delta>5) return;
    event.stopPropagation();
    useApp.getState().focus(owner,id);
  };
  return <group ref={ref} position={p} onClick={activate}
    onPointerOver={event=>{
      event.stopPropagation();
      if(content.current&&!outline.current){outline.current=new BoxHelper(content.current,'#298b79');scene.add(outline.current);}
      hover(name,owner,id);
    }} onPointerOut={()=>{reset();hover('','','');}}>
    <group ref={content}>{children}</group>
    {inspected&&<>
      <lineSegments frustumCulled={false} renderOrder={2} raycast={passThrough}>
        <bufferGeometry><bufferAttribute ref={connector} attach="attributes-position" args={[points,3]}/></bufferGeometry>
        <lineBasicMaterial color="#258d7c" opacity={.72} transparent depthTest={false} depthWrite={false}/>
      </lineSegments>
      <group ref={marker}>
        <Html center zIndexRange={[6,2]} style={{pointerEvents:'none'}}>
          <span className="scene-target" data-part={id} data-owner={owner} aria-hidden>+</span>
        </Html>
      </group>
    </>}
  </group>;
}
