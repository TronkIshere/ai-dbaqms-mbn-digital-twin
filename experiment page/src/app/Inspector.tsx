import { useState } from 'react';
import { Activity, ArrowDownUp, ArrowUpRight, Beaker, CircleGauge, Cpu, Focus, Scan, Sparkles, X } from 'lucide-react';
import { parts } from '../scene/parts';
import { choices, compatibility, selected } from '../domain/hardware';
import { keys, localized, PARAMETERS, type Parameter, type Pair } from '../domain/config';
import { assessment, parseIntent, type Intent } from '../domain/contracts';
import { activeAlerts, ambientCO2, biologyScore, density, flowFor, hasFault, maintenance, particleFilter, phaseOf, power, summary, type Action } from '../domain/simulation';
import { useApp } from './store';
import { currency, fixed, useLabels, type Label } from './ui';

const actionLabels:Record<Action,Label>={
  water:'waterAction',medium:'mediumAction',harvest:'harvestAction',replace:'replaceAction',batch:'batchAction',
  clean:'cleanAction',inspect:'inspectAction',filter:'filterAction',calibrate:'calibrateAction',repair:'repairAction',hardware:'hardwareAction',
};
const warnings:Record<string,Pair>={
  PSU_HEADROOM:['Nguồn thiếu dự trữ công suất','Power supply headroom is insufficient'],
  DRIVER_REQUIRED:['Thiếu driver tải','Power driver required'],
  I2C_ADDRESS:['Hai SCD4x cùng địa chỉ. Cần mux hoặc bus riêng.','Two SCD4x units share an address. Use a mux or separated buses.'],
  UART_MAPPING:['Cần xác minh ánh xạ hai kênh UART.','Verify both UART channels.'],
  CO2_RANGE:['CO₂ ngoài dải của cấu hình đo.','CO₂ outside the specified configuration range.'],
  FLOW_CAPACITY:['Yêu cầu lưu lượng vượt khả năng bơm minh họa.','Requested flow exceeds illustrative pump capacity.'],
  FILTER_PRESSURE:['Lưu lượng yêu cầu vượt cấu hình lõi lọc.','Requested flow exceeds the filter configuration.'],
  O2_UNRESOLVED:['O₂ là tùy chọn và đang dưới khả năng định lượng.','Optional O₂ is currently unresolved.'],
  ANALOG_VERIFY:['Xác minh mức điện áp và mạch điều hòa pH.','Verify voltage levels and pH conditioning.'],
};
const growth:Record<string,Pair>={
  BLANK:['Đối chứng','Control'],LAG:['Thích nghi','Acclimating'],EXPONENTIAL:['Tăng trưởng','Growing'],STATIONARY:['Ổn định mật độ','Stationary density'],DECLINE:['Suy giảm','Declining'],
};
const reasons:Record<string,Pair>={
  EVAPORATION:['Mức dịch và tốc độ bay hơi','Volume and evaporation'],SERVICE_AGE:['Thời gian từ lần kiểm tra','Since last inspection'],
  BATCH_AGE:['Tuổi mẻ và mốc 28 ngày','Batch age and 28-day milestone'],NUTRIENT:['Mức dinh dưỡng giả lập','Simulated nutrients'],
  DENSITY:['Mật độ hiện tại và mức tăng minh họa','Density and illustrative growth'],BIO_STRESS:['Tuổi mẻ và stress','Batch age and stress'],
  CLEAN_AGE:['Thời gian từ lần vệ sinh','Since cleaning'],CALIBRATION:['Thời hạn và drift','Calibration age and drift'],
  FILTER_LOAD:['Tải lọc và tuổi lõi','Loading and filter age'],PUMP_FLOW:['Lưu lượng khí thực tế','Effective aeration flow'],
};

function StatusLine({label,value,tone=''}:{label:string;value:string;tone?:string}) {
  return <div className="status-line"><span>{label}</span><b className={tone}><i/>{value}</b></div>;
}
function Stat({label,value,unit}:{label:string;value:string;unit:string}){
  return <div className="detail-stat"><span>{label}</span><strong>{value}</strong><small>{unit}</small></div>;
}

function ComponentPanel() {
  const sim=useApp(s=>s.sim);
  const owner=useApp(s=>s.selectedNode);
  const component=useApp(s=>s.component);
  const lang=useApp(s=>s.lang);
  const go=useApp(s=>s.go);
  const frame=useApp(s=>s.frame);
  const change=useApp(s=>s.hardware);
  const resize=useApp(s=>s.resize);
  const mode=useApp(s=>s.mode);
  const l=useLabels();
  const spec=parts[component]??parts.overview;
  const installed=spec.slot?selected(sim.parts,spec.slot):undefined;
  const [option,setOption]=useState<string|null>(null);
  const node=sim.nodes.find(n=>n.id===owner);
  const hub=owner.startsWith('HUB-')?sim.hubs[Number(owner.slice(4))-1]:undefined;
  const data=owner==='PM'?particleFilter(sim):undefined;
  const read=node?sim.measurements[node.id]:hub?.previous??undefined;
  const cause=node?activeAlerts(sim).filter(a=>a.nodeId===node.id):[];
  const score=node?biologyScore(sim,node):null;
  const hardwareFault=cause.some(a=>a.rule.startsWith('HW'));
  const offline=node&&((node.id==='BN-001'&&hasFault(sim,'offline',node.id))||(node.hub===0&&hasFault(sim,'shared','0')));
  const chosen=option&&spec.slot&&choices(spec.slot).some(h=>h.id===option)?option:installed?.id;
  const dry=particleFilter(sim);
  const results=compatibility(sim.parts,sim.settings.flow,sim.settings.sampleFlow,sim.pmEnabled?dry.flow:0,ambientCO2(sim),read?.oxygen?Math.abs(read.oxygen-sim.settings.oxygen):0);
  return <div className="property-panel">
    <div className="side-title">
      <p className="eyebrow"><span className="mini-dot"/>{l('inspector')}</p>
      <div className="property-id"><h2>{owner==='PM'?'PM / HEPA':owner}</h2><span className="device-tag">{node?(node.blank?l('blank'):l('algae')):hub?l('sharedHub'):l('optional')}</span></div>
      <p className="muted">{component==='overview'&&node?node.blank?l('blank')+' · BBM': 'Chlorella vulgaris · '+node.batch:localized(lang,spec.name)}</p>
    </div>
    <div className="property-content">
      {node&&<>
        <div className="status-board">
          <StatusLine label={l('hardwareHealth')} value={offline?l('offline'):hardwareFault?l('alerts'):node.active?l('online'):l('standby')} tone={offline||hardwareFault?'fault':''}/>
          <StatusLine label={l('nodeHealth')} value={score!==null&&score<60?l('alerts'):localized(lang,growth[phaseOf(sim,node)])} tone={score!==null&&score<60?'fault':node.blank?'neutral':''}/>
          <StatusLine label={l('measurementQuality')} value={read?read.reportedRate===null?'NQ':'VALID':l('samplePending')} tone={read&&read.reportedRate!==null?'':'neutral'}/>
        </div>
        <h3 className="tiny-heading"><Activity size={14}/>{l('now')}</h3>
        <div className="detail-stats">
          <Stat label={l('vesselVolume')} value={fixed(node.volume,2)} unit="L"/>
          <Stat label={l('flowRate')} value={fixed(flowFor(sim,node),2)} unit="L/min"/>
          <Stat label={l('bioDensity')} value={fixed(node.blank?0:density(node),2)} unit="g/L"/>
          <Stat label="pH" value={fixed(node.ph,2)} unit="pH"/>
        </div>
      </>}
      {hub&&<div className="status-board"><StatusLine label={l('phase')} value={hub.phase} /><StatusLine label={l('selectNode')} value={hub.selected??'—'}/><StatusLine label={l('quality')} value={read?read.reportedRate===null?'NQ':'VALID':'—'}/></div>}
      {data&&<div className="detail-stats">
        <Stat label="PM₂.₅ IN" value={fixed(data.inletPM25)} unit="µg/m³"/><Stat label="PM₂.₅ OUT" value={fixed(data.outletPM25)} unit="µg/m³"/>
        <Stat label="CADR" value={fixed(data.cadr)} unit="m³/h"/><Stat label="ΔP" value={fixed(data.drop)} unit="Pa"/>
      </div>}
      <div className="button-row inspector-actions">
        <button className="small-btn" onClick={()=>frame('focus')}><Focus size={15}/>{l('focus')}</button>
        <button className="small-btn" aria-pressed={mode==='isolated'} onClick={()=>go(mode==='isolated'?'assembled':'isolated')}><Scan size={15}/>{l('isolated')}</button>
      </div>
      <section className="property-section">
        <h3>{localized(lang,spec.name)}</h3>
        <p>{localized(lang,spec.description)}</p>
        <dl className="kv">
          <dt>{l('identifier')}</dt><dd>{owner}/{component.toUpperCase()}</dd>
          <dt>{l('reference')}</dt><dd>{spec.source}</dd>
          {spec.inOut&&<><dt>{l('connections')}</dt><dd>{spec.inOut}</dd></>}
          {installed&&<>
            <dt>{l('manufacturer')}</dt><dd>{installed.maker}</dd>
            <dt>{l('name')}</dt><dd>{installed.name}</dd>
            <dt>{l('voltage')}</dt><dd>{installed.voltage??l('unknown')}</dd>
            <dt>{l('protocol')}</dt><dd>{installed.bus??l('unknown')}</dd>
            <dt>{l('range')}</dt><dd>{[installed.range,installed.size].filter(Boolean).join(' · ')||l('unknown')}</dd>
            <dt>{l('cost')}</dt><dd>{currency(installed.cost)}</dd>
          </>}
        </dl>
        {installed?.URL&&<a className="datasheet-link" target="_blank" rel="noreferrer" href={installed.URL}>{l('datasheet')}<ArrowUpRight size={13}/></a>}
        {installed?.special&&<p className="muted">{installed.special}</p>}
      </section>
      {spec.slot&&choices(spec.slot).length>1&&<section className="property-section">
        <h3>{l('replace')}</h3>
        <div className="stack">
          <select aria-label={l('replace')} value={chosen} onChange={e=>setOption(e.target.value)}>
            {choices(spec.slot).map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <button className="small-btn primary" disabled={chosen===installed?.id||!chosen} onClick={()=>{
            if(spec.slot&&chosen)change(spec.slot,chosen);setOption(null);
          }}><ArrowDownUp size={14}/>{l('replaceApply')}</button>
        </div>
      </section>}
      {results.length>0&&component!=='overview'&&<section className="property-section"><h3>{l('compatibility')}</h3><ul className="plain-list">{results.map(key=><li key={key}>{localized(lang,warnings[key])}</li>)}</ul></section>}
      {node&&<section className="property-section">
        <h3>{l('assignment')}</h3>
        <div className="stack">
          <select aria-label={l('assignment')} value={node.hub} onChange={e=>resize('assign',node.id,Number(e.target.value))}>{sim.hubs.map((_,i)=><option key={i} value={i}>HUB-{String(i+1).padStart(2,'0')}</option>)}</select>
          <button className="small-btn" onClick={()=>resize('toggle',node.id)}>{l('standbyToggle')}</button>
        </div>
      </section>}
    </div>
  </div>;
}
const groups=['air','gas','culture','pm'] as const;
function Value({id}:{id:Parameter}) {
  const lang=useApp(s=>s.lang);
  const value=useApp(s=>s.sim.settings[id]);
  const edit=useApp(s=>s.edit);
  const l=useLabels();
  const param=PARAMETERS[id];
  const name=localized(lang,param.label);
  const outside=param.range&&(value<param.range[0]||value>param.range[1]);
  return <div className="parameter">
    <div className="parameter-title">
      <label htmlFor={'param-'+id} title={param.description?localized(lang,param.description):name}>{name}</label>
      <div className="param-value"><input type="number" aria-label={name+' '+param.unit} min={param.min} max={param.max} step={param.step}
        value={value} onChange={e=>{if(e.target.value!=='') edit(id,e.target.valueAsNumber);}}/><small>{param.unit}</small>
      <button className="icon-btn" title={l('reset')+' '+name} aria-label={l('reset')+' '+name} onClick={()=>edit(id,param.value)}>↺</button></div>
    </div>
    <input id={'param-'+id} type="range" min={param.min} max={param.max} step={param.step} value={value} onChange={e=>edit(id,e.target.valueAsNumber)}/>
    {param.range&&<small className={outside?'error':'muted'}>{outside?l('warnRange'):l('limits')} · {param.range.join('–')} {param.unit}</small>}
  </div>;
}
function ControlsPanel() {
  const l=useLabels();
  const [adv,setAdv]=useState(false);
  const sim=useApp(s=>s.sim);
  const switchSystem=useApp(s=>s.switchSystem);
  const [group,setGroup]=useState<typeof groups[number]>('air');
  return <div className="side-content property-scroll">
    <h2>{l('controls')}</h2>
    <nav className="segmented">{groups.map(key=><button key={key} className={key===group?'active':''} onClick={()=>setGroup(key)}>{l(key)}</button>)}</nav>
    <label className="check toggle advanced"><input type="checkbox" checked={adv} onChange={e=>setAdv(e.target.checked)}/>{l('advanced')}</label>
    {group==='air'&&<div className="property-section compact">
      <label className="check"><input type="checkbox" checked={sim.room} onChange={()=>switchSystem('room')}/>{l('room')}</label>
      {sim.room&&<p className="muted">{l('roomHint')}</p>}
    </div>}
    {group==='pm'&&<label className="check property-section compact"><input type="checkbox" checked={sim.pmEnabled} onChange={()=>switchSystem('pmEnabled')}/>{l('dryBranch')}</label>}
    {keys.filter(k=>PARAMETERS[k].section===group&&(adv||!PARAMETERS[k].advanced)).map(key=><Value id={key} key={key}/>)}
  </div>;
}
function MaintenancePanel() {
  const sim=useApp(s=>s.sim);
  const target=useApp(s=>s.selectedNode);
  const act=useApp(s=>s.service);
  const lang=useApp(s=>s.lang);
  const n=sim.nodes.find(n=>n.id===target)??sim.nodes[0];
  const [action,setAction]=useState<Action>('water');
  const [percent,setPercent]=useState(25);
  const [last,setLast]=useState<string|null>(null);
  const l=useLabels();
  return <div className="side-content property-scroll">
    <h2>{l('estimation')}</h2>
    <p className="muted">{l('estimateNote')}</p>
    <div className="property-section">
      <h3>{n.id} · {n.batch??l('blank')}</h3>
      <label className="field-label">{l('action')}
        <select aria-label={l('action')} value={action} onChange={e=>setAction(e.target.value as Action)}>{Object.entries(actionLabels).map(([id,key])=><option key={id} value={id}>{l(key)}</option>)}</select>
      </label>
      {['water','medium','harvest'].includes(action)&&<label className="field-label">{l('quantity')} (%)<input type="number" min={1} max={100} value={percent} onChange={e=>setPercent(e.target.valueAsNumber||1)}/></label>}
      <button className="small-btn primary" onClick={()=>{act(n.id,action,percent);setLast(l(actionLabels[action]));}}>{l('apply')}</button>
      {last&&<p className="muted" role="status">✓ {last}</p>}
    </div>
    <div className="maintenance-list">{maintenance(sim,n).map(item=><div key={item.key}>
      <div><b>{l(actionLabels[item.key])}</b><small>{localized(lang,reasons[item.reason])}</small></div>
      <strong>{item.hours===null?l('unknownETA'):item.hours===0?l('due'):item.hours<1?Math.ceil(item.hours*60)+' '+l('minutes'):item.hours<24?Math.ceil(item.hours)+' '+l('hours'):(item.hours/24).toFixed(1)+' '+l('days')}</strong>
    </div>)}</div>
  </div>;
}
const examples:readonly Pair[]=[
  ['Giải thích sức khỏe BN-001','Explain health of BN-001'],['So sánh BN-001 BN-002','Compare BN-001 BN-002'],
  ['Báo cáo ngày','Daily report'],['Lấy mẫu BN-001','Sample BN-001'],['Giảm LED BN-001 65','Decrease LED BN-001 65'],
  ['Thêm nút','Add node'],['Đổi lưu lượng BN-001 1','Change aeration BN-001 1'],['Kiểm tra bảo trì','Check maintenance'],
  ['Tóm tắt cảnh báo','Summarize alerts'],
];
const kinds:Record<Intent['kind'],Pair>={
  health:['Đánh giá quy tắc','Rule assessment'],compare:['So sánh nút','Node comparison'],alerts:['Cảnh báo đang mở','Current alerts'],
  daily:['Tổng hợp dữ liệu mô phỏng','Simulated daily summary'],maintenance:['Ước tính bảo trì','Maintenance estimate'],
  request:['Yêu cầu lấy mẫu đã xếp hàng','Measurement request queued'],proposal:['Chờ phê duyệt thay đổi','Change pending approval'],
  unsupported:['Chưa hỗ trợ lệnh này','Unsupported command'],unsafe:['Lệnh bị từ chối vì vượt giới hạn vận hành','Command rejected by operating guardrails'],unavailable:['Dịch vụ mô phỏng đang gián đoạn','Mock service unavailable'],
};
function AgentPanel() {
  const l=useLabels();
  const sim=useApp(s=>s.sim);
  const lang=useApp(s=>s.lang);
  const target=useApp(s=>s.selectedNode);
  const send=useApp(s=>s.intent);
  const proposal=useApp(s=>s.proposal);
  const [prompt,setPrompt]=useState('');
  const [intent,setIntent]=useState<Intent|null>(null);
  const [decision,setDecision]=useState('');
  const n=sim.nodes.find(n=>n.id===target)??sim.nodes[0];
  const report=assessment(sim,n.id,lang);
  const stats=summary(sim);
  const execute=(text:string)=>{
    const answer=parseIntent(sim,text,n.id);
    setIntent(answer);setDecision('');send(answer);
  };
  return <div className="side-content property-scroll">
    <h2>{l('scripted')}</h2>
    <p className="muted">{l('agentNote')}</p>
    <div className="agent-assessment"><Sparkles size={15}/><span>{n.id} · {report.status}</span><small>{report.measurement_quality}</small></div>
    <form className="stack" onSubmit={e=>{e.preventDefault();if(prompt.trim())execute(prompt);}}>
      <label className="field-label">{l('command')}<textarea value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={180} rows={2} aria-label={l('command')}/></label>
      <button className="small-btn primary" type="submit" disabled={!prompt.trim()}>{l('send')}</button>
    </form>
    <div className="agent-samples">{examples.map(pair=><button className="small-btn" key={pair[1]} onClick={()=>{const text=localized(lang,pair);setPrompt(text);execute(text);}}>{localized(lang,pair)}</button>)}</div>
    {intent&&<section aria-live="polite" className="property-section">
      <h3>{localized(lang,kinds[intent.kind])}</h3>
      {intent.kind==='compare'&&intent.ids.map(id=>{
        const node=sim.nodes.find(n=>n.id===id)!;
        return <p key={id}>{id} · {fixed(flowFor(sim,node),2)} L/min · {fixed(node.ph,2)} pH · {fixed(density(node),2)} g/L</p>;
      })}
      {intent.kind==='daily'&&<p>{stats.count} Bio-Node · {stats.valid.length}/{stats.samples.length} VALID · {stats.watt.toFixed(1)} W</p>}
      {intent.kind==='alerts'&&<p>{activeAlerts(sim).map(a=>a.rule+':'+a.nodeId).slice(0,8).join(' · ')||'—'}</p>}
      {intent.kind==='health'&&<p>{report.status} · {l('quality')} {report.measurement_quality} · [{report.evidence_ids.join(', ')||'—'}]</p>}
      {intent.kind==='maintenance'&&<p>{report.recommended_actions.map(key=>l(actionLabels[key])).join(' · ')||l('unknownETA')}</p>}
      <ol className="trace-list">{intent.trace.map(t=><li key={t}>{t}</li>)}</ol>
      {intent.proposal&&<div className="stack">
        <code>{intent.proposal.nodeId} / {intent.proposal.action} / {intent.proposal.value}</code>
        <div className="button-row"><button disabled={!!decision} className="small-btn primary" onClick={()=>{proposal(intent.proposal!,true);setDecision(l('approve'));}}>{l('approve')}</button>
          <button disabled={!!decision} className="small-btn" onClick={()=>{proposal(intent.proposal!,false);setDecision(l('reject'));}}>{l('reject')}</button></div>
        {decision&&<small>{decision}</small>}
      </div>}
    </section>}
    <p className="muted">{report.model_id}</p>
  </div>;
}
export function Inspector({mobileClose}:{mobileClose:()=>void}) {
  const l=useLabels();
  const tab=useApp(s=>s.inspectTab);
  const set=useApp(s=>s.set);
  const sim=useApp(s=>s.sim);
  const node=sim.nodes.find(n=>n.id===useApp.getState().selectedNode);
  return <aside id="inspector-sidebar" className="inspector" aria-label={l('inspector')}>
    <div className="side-tabs">
      {([['component',Cpu],['controls',CircleGauge],['maintenance',Beaker],['agent',Sparkles]] as const).map(([key,Icon])=>
        <button key={key} title={l(key)} aria-label={l(key)} aria-pressed={tab===key} className={tab===key?'active':''} onClick={()=>set('inspectTab',key)}><Icon size={17}/></button>)}
      <button title={l('close')} aria-label={l('close')} className="drawer-close icon-btn" onClick={mobileClose}><X size={17}/></button>
    </div>
    {tab==='component'?<ComponentPanel/>:tab==='controls'?<ControlsPanel/>:tab==='maintenance'?<MaintenancePanel/>:<AgentPanel/>}
    <div className="inspector-footer"><span><i className="status-dot"/>{l('simulated')}</span><span>{fixed(power(sim,node))} W</span></div>
  </aside>;
}
