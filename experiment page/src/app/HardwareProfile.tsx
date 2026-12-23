import { useState } from 'react';
import { localized, type Lang, type Pair } from '../domain/config';
import { ambientReading, observe, type Observable } from '../domain/observations';
import { capabilityLabels, hardwareProfiles, profileCost, profileIds, referenceCost, type Capability } from '../domain/profiles';
import { budget } from '../domain/hardware';
import { profileOf, supportOf, type ManualKind, type Node, type Simulation } from '../domain/simulation';
import { useApp } from './store';
import { availabilityText, clockText, csv, currency, download, fixed, observationText, useLabels } from './ui';

export function ProfileSwitch() {
  const lang=useApp(s=>s.lang);
  const active=useApp(s=>s.sim.hardwareProfile);
  const profile=useApp(s=>s.profile);
  return <div className="segmented" role="group" aria-label={localized(lang,['Cấu hình phần cứng','Hardware profile'])}>
    {profileIds.map(id=><button key={id} type="button" className={'text-[#315b5e] whitespace-nowrap '+(id===active?'active font-semibold':'')} aria-pressed={id===active}
      title={localized(lang,hardwareProfiles[id].summary)} onClick={()=>profile(id)}>{localized(lang,hardwareProfiles[id].label)}</button>)}
  </div>;
}
const rows:readonly (readonly [Observable,Capability,string,number])[]=[
  ['waterTemp','water_temperature','°C',1],['light','light_intensity','lx',0],['ph','online_ph','',2],
  ['flow','gas_flow_sensor','L/min',2],['od','manual_od','',2],['volume','water_level_sensor','L',2],['power','power_sensor','W',1],
];
/** Every quantity with its source or the reason it has no value. Nothing here comes from hidden simulator state. */
export function ObservationList({sim,node}:{sim:Simulation;node:Node}) {
  const lang=useApp(s=>s.lang);
  const l=useLabels();
  return <dl className="kv grid grid-cols-[auto_minmax(0,1fr)] gap-x-[7px] gap-y-1.5 mx-0 mt-2 mb-2.5" data-testid="observations">
    {rows.map(([key,capability,unit,digits])=>{
      const seen=observe(sim,node,key);
      const label=key==='ph'?'pH':key==='od'?'OD':key==='flow'?l('flowRate'):localized(lang,capabilityLabels[capability]);
      return <div key={key} className="contents"><dt>{label}</dt><dd>{observationText(seen,lang,unit,digits)}</dd></div>;
    })}
  </dl>;
}
const manualLabels:Record<ManualKind,Pair>={ph:['pH','pH'],flow:['Lưu lượng (L/min)','Flow (L/min)'],od:['OD','OD']};
export function ManualEntry({sim,node}:{sim:Simulation;node:Node}) {
  const lang=useApp(s=>s.lang);
  const log=useApp(s=>s.logManual);
  const [kind,setKind]=useState<ManualKind>('ph');
  const [value,setValue]=useState('');
  const kinds=(Object.keys(manualLabels) as ManualKind[]).filter(k=>supportOf(sim,node,`manual_${k}`)==='MANUAL');
  const chosen=kinds.includes(kind)?kind:kinds[0];
  if(!chosen) return null;
  return <section className="property-section"><h3>{localized(lang,['Nhập số đo thủ công','Record a manual measurement'])}</h3>
    <form className="stack" onSubmit={e=>{e.preventDefault();if(value.trim()) {log(node.id,chosen,Number(value));setValue('');}}}>
      <select aria-label={localized(lang,['Đại lượng đo','Measured quantity'])} value={chosen} onChange={e=>setKind(e.target.value as ManualKind)}>{kinds.map(k=><option key={k} value={k}>{localized(lang,manualLabels[k])}</option>)}</select>
      <input type="number" step="any" min={0} aria-label={localized(lang,['Giá trị đo','Measured value'])} value={value} onChange={e=>setValue(e.target.value)}/>
      <div className="button-row"><button className="small-btn primary" type="submit" disabled={!value.trim()}>{localized(lang,['Lưu số đo','Save reading'])}</button>
        <button className="small-btn" type="button" onClick={()=>log(node.id,chosen)}>{localized(lang,['Lấy mẫu mô phỏng','Simulate a sample'])}</button></div>
    </form>
  </section>;
}
export function EnvironmentPanel({sim}:{sim:Simulation}) {
  const lang=useApp(s=>s.lang);
  const a=ambientReading(sim);
  const text=(value:number|null|undefined,unit:string,digits=1)=>value===null||value===undefined?'—':fixed(value,digits)+' '+unit;
  return <section className="property-section" data-testid="environment"><h3>{localized(lang,['Giám sát môi trường','Environment monitoring'])}</h3>
    <dl className="kv grid grid-cols-[auto_minmax(0,1fr)] gap-x-[7px] gap-y-1.5 mx-0 mt-2 mb-0.5">
      <dt>CO₂</dt><dd>{text(a.session?.co2,'ppm',0)}</dd>
      <dt>{localized(lang,['Nhiệt độ tại buồng','Chamber temperature'])}</dt><dd>{text(a.session?.gasTemp,'°C')}</dd>
      <dt>{localized(lang,['Độ ẩm tại buồng','Chamber humidity'])}</dt><dd>{text(a.session?.gasHumidity,'%')}</dd>
      <dt>{localized(lang,['Trạng thái','Status'])}</dt><dd>{localized(lang,availabilityText[a.status])}</dd>
      <dt>{localized(lang,['Lần đo','Measured'])}</dt><dd>{a.session?clockText(a.session.time+sim.scenario.startHour*3600)+' · '+Math.round((a.age??0)/60)+' '+localized(lang,['phút trước','min ago']):'—'}</dd>
    </dl>
    <p className="muted">{localized(lang,['Dùng chung SCD41 và SHT31 của Hub qua kênh ENV-01. Nhiệt độ và độ ẩm đo sau đường ống nên có thể khác không khí bên ngoài.','Shares the Hub SCD41 and SHT31 through channel ENV-01. Temperature and humidity are read after the tubing and can differ from outside air.'])}</p>
  </section>;
}
export function SessionTable({sim}:{sim:Simulation}) {
  const lang=useApp(s=>s.lang);
  return <table className="bom-table border-collapse w-full mx-0 my-[7px]" data-testid="sessions">
    <thead><tr>{([['Thời gian','Time'],['Nguồn','Source'],['Kênh','Channel'],['CO₂ (ppm)','CO₂ (ppm)'],['T / RH','T / RH'],['Kết quả','Result']] as const).map(h=><th key={h[1]}>{localized(lang,h)}</th>)}</tr></thead>
    <tbody>{sim.sessions.slice(0,8).map(x=><tr key={x.id}><td>{clockText(x.time+sim.scenario.startHour*3600)}</td><td>{x.sourceId}</td><td>{x.channelId}</td>
      <td>{fixed(x.co2,0)}</td><td>{fixed(x.gasTemp)} / {fixed(x.gasHumidity,0)}</td><td title={x.flags.join(' · ')}>{x.flags.filter(f=>f!=='CHAMBER_TRH').join(' · ')||x.validity}</td></tr>)}</tbody>
  </table>;
}
export function ProfileNotes({sim,lang}:{sim:Simulation;lang:Lang}) {
  const profile=profileOf(sim);
  return <section className="property-section"><h3>{localized(lang,profile.label)}</h3><p>{localized(lang,profile.summary)}</p>
    <ul className="plain-list mx-0 my-1.5 pl-[15px] list-disc">{profile.limitations.map(x=><li key={x[1]}>{localized(lang,x)}</li>)}</ul>
  </section>;
}
export function ProfileBudget({sim}:{sim:Simulation}) {
  const l=useLabels();
  const lang=useApp(s=>s.lang);
  const out=profileCost(sim.nodes.filter(n=>!n.blank).length);
  return <section className="telemetry-content px-[13px] py-2.5 min-h-full overflow-auto">
    <div className="data-heading"><h2>{l('bom')}</h2>
      <button className="small-btn" onClick={()=>download('bom.csv',csv([[l('subsystem'),l('name'),l('quantity'),l('unitCost'),l('subtotal')],...out.rows.map(r=>[r.group,localized(lang,r.name),r.quantity,r.cost,r.subtotal])]),'text/csv')}>CSV</button>
      <button className="small-btn" onClick={()=>download('hardware-config.json',{source:'SIMULATED',hardware_profile:sim.hardwareProfile,nodes:sim.nodes.length,hubs:sim.hubs.length,estimate_vnd:out.total})}>JSON</button>
    </div>
    <div className="reading-grid grid grid-cols-3 gap-[5px] mx-0 my-[5px]">
      <span>{l('total')}<b data-testid="cost-total">{currency(out.total)}</b></span><span>{l('remaining')}<b>{currency(budget-out.total)}</b></span>
      <span>{localized(lang,['Trước tối ưu, 2 bình tảo','Before optimisation, 2 cultures'])}<b>{currency(referenceCost)}</b></span>
      {Object.entries(out.groupTotals).map(([group,total])=><span key={group}>{group==='Lab'?localized(lang,['Vật tư','Supplies']):group}<b>{currency(total)}</b></span>)}
    </div>
    <p className="muted">{localized(lang,['Giá dự kiến ngày 23/12/2026, chưa có báo giá và chưa gồm phí vận chuyển. Giá bình, LED, khung và nguồn dùng chung là mức mục tiêu.','Estimates dated 23 Dec 2026 without supplier quotes or shipping. Vessel, LED, stand and shared supply prices are targets.'])}</p>
    <table className="bom-table border-collapse w-full mx-0 my-[7px]"><thead><tr><th>{l('name')}</th><th>{l('subsystem')}</th><th>{l('quantity')}</th><th>{l('unitCost')}</th><th>{l('subtotal')}</th></tr></thead>
      <tbody>{out.rows.map(r=><tr key={r.group+r.name[1]}><td>{localized(lang,r.name)}</td><td>{r.group}</td><td>{r.quantity}</td><td>{currency(r.cost)}</td><td>{currency(r.subtotal)}</td></tr>)}</tbody>
    </table>
  </section>;
}
