import { useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Bell, ChevronDown, ChevronUp, Clock3, Code2, Download, ListChecks, Radio, Receipt, Repeat2 } from 'lucide-react';
import { localized, type Pair } from '../domain/config';
import { inputFor, endpoints, runMock, timestamp, type Endpoint } from '../domain/contracts';
import { bom, budget } from '../domain/hardware';
import { checks, ruleInfo } from '../domain/rules';
import { AMBIENT_SOURCE, channels, channelState, hubId, metricCapability, phases, profileOf, reports, sampleFlowFor, type EventKind, type Metric } from '../domain/simulation';
import { reportedAmbient } from '../domain/observations';
import { EnvironmentPanel, ProfileBudget, SessionTable } from './HardwareProfile';
import { useApp } from './store';
import { availabilityText, clockText, csv, currency, download, fixed, useLabels } from './ui';

const metrics:Record<Metric,[Pair,string]> = {
  co2:[['CO₂ không khí','Ambient CO₂'],'ppm'],co2In:[['CO₂ đầu vào','Inlet CO₂'],'ppm'],co2Out:[['CO₂ đầu ra','Outlet CO₂'],'ppm'],
  delta:[['Chênh CO₂ và độ không đảm bảo','CO₂ difference and uncertainty'],'ppm'],
  rate:[['Tốc độ trao đổi CO₂','CO₂ exchange rate'],'g/h'],oxygen:[['O₂ đầu ra','Outlet O₂'],'% v/v'],
  pm25:[['PM2.5','PM2.5'],'µg/m³'],pm10:[['PM10','PM10'],'µg/m³'],waterTemp:[['Nhiệt độ dịch','Water temperature'],'°C'],
  ph:[['pH','pH'],'pH'],flow:[['Lưu lượng','Aeration flow'],'L/min'],light:[['Độ rọi','Illuminance'],'lx'],
  density:[['Sinh khối','Biomass density'],'g/L'],od:[['Mật độ quang','Optical density'],'OD'],
  volume:[['Thể tích dịch','Culture volume'],'L'],nutrients:[['Dinh dưỡng','Nutrients'],'%'],
  filter:[['Tải lọc','Filter loading'],'%'],power:[['Công suất','Power'],'W'],health:[['Điểm trạng thái mẻ','Culture health score'],'/100'],
  quality:[['Chất lượng phép đo','Measurement quality'],'0 / 1'],maintenance:[['Thời gian đến bảo trì','Time to maintenance'],'h'],
  gasTemp:[['Nhiệt độ khí tại buồng đo','Chamber gas temperature'],'°C'],gasHumidity:[['Độ ẩm khí tại buồng đo','Chamber gas humidity'],'%'],
};

function Chart() {
  const l=useLabels();
  const lang=useApp(s=>s.lang);
  const sim=useApp(s=>s.sim);
  const target=useApp(s=>s.selectedNode);
  const n=sim.nodes.find(n=>n.id===target)??sim.nodes[0];
  const hold=useApp(s=>!s.running);
  const [picked,setMetric]=useState<Metric>('co2Out');
  const [other,setCompare]=useState('');
  // Only quantities this node can report are offered, so an absent sensor never gets a chart.
  const offered=(Object.keys(metrics) as Metric[]).filter(key=>reports(sim,n,metricCapability[key]));
  const metric=offered.includes(picked)?picked:'co2Out';
  const peers=sim.nodes.filter(node=>node.id!==n.id&&reports(sim,node,metricCapability[metric]));
  const compare=peers.some(node=>node.id===other)?other:'';
  const [range,setRange]=useState(12);
  const label=localized(lang,metrics[metric][0]);
  const unit=metrics[metric][1];
  const measure=sim.measurements[n.id];
  const series=useMemo(()=>sim.history.filter(row=>row.at>=sim.clock-range*3600).map(row=>{
    const value=row.nodes[n.id]?.[metric]??null;
    const uncertainty=metric==='delta'&&value!==null&&row.at===(sim.history.at(-1)?.at??0)?measure?.uncertainty??null:null;
    return { at:row.at, a:value, b:compare ? row.nodes[compare]?.[metric]??null : metric==='co2Out'?row.nodes[n.id]?.co2In??null:null,
      reference:row.nodes[n.id]?.co2??null,uncertainty:uncertainty!==null&&value!==null?[value-uncertainty,value+uncertainty]:null };
  }),[sim.history,sim.clock,range,metric,n.id,compare,measure?.uncertainty]);
  const value=series.filter(p=>p.a!==null).at(-1)?.a??null;
  const exportSeries=()=>download('telemetry-'+metric+'.csv',csv([
    ['source','time_s','node_id',metric,unit,'comparison'],
    ...series.map(row=>['SIMULATED',row.at,n.id,row.a,unit,row.b]),
  ]),'text/csv');
  return <section className="chart-panel h-full grid grid-rows-[auto_minmax(90px,1fr)_auto] px-[13px] pt-[11px] pb-[7px]" aria-label={l('charts')}>
    <div className="chart-heading flex justify-between items-start gap-[5px]">
      <div>
        <div className="chart-title flex gap-1.5 items-center"><h2>{label}</h2><span className="data-unit px-1 py-0.5 whitespace-nowrap">{unit}</span></div>
        <div className="chart-key flex gap-[11px] items-center mx-0 mt-[7px] mb-0.5 whitespace-nowrap">
          <span><i className="plot-key inline-block w-4 h-0 solid"/>{n.id}</span>
          {(metric==='co2Out'||compare)&&<span><i className="plot-key inline-block w-4 h-0 dashed"/>{compare||'CO₂ IN'}</span>}
          <span className="current-point">{value!==null?fixed(value,metric==='rate'?4:1)+' '+unit:l('samplePending')}</span>
        </div>
      </div>
      <div className="chart-controls flex flex-wrap justify-end gap-1 items-center">
        <select aria-label={l('charts')} value={metric} onChange={e=>setMetric(e.target.value as Metric)}>{offered.map(key=><option key={key} value={key}>{localized(lang,metrics[key][0])}</option>)}</select>
        <select aria-label={l('compare')} value={compare} onChange={e=>setCompare(e.target.value)}><option value="">{l('compare')}</option>{peers.map(node=><option key={node.id} value={node.id}>{node.id}</option>)}</select>
        <select aria-label={l('timeWindow')} value={range} onChange={e=>setRange(Number(e.target.value))}><option value={1}>1 h</option><option value={6}>6 h</option><option value={12}>12 h</option><option value={24}>24 h</option><option value={168}>7 d</option></select>
        <button className="small-btn icon-btn" title={l('export')} aria-label={l('export')+' CSV'} onClick={exportSeries}><Download size={15}/></button>
      </div>
    </div>
    <div className="plot min-w-0 min-h-20 relative">
      {series.length<2||series.every(row=>row.a===null)?<p className="empty-chart grid place-items-center h-full">{l('noSamples')}</p>:
      <ResponsiveContainer width="100%" height="100%" minWidth={1}>
        <ComposedChart data={series} margin={{top:13,right:12,bottom:0,left:-12}}>
          <defs><linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#73beb1" stopOpacity={.27}/><stop offset="100%" stopColor="#73beb1" stopOpacity=".025"/></linearGradient></defs>
          <CartesianGrid stroke="#e1eaeb" vertical={false} strokeDasharray="3 4"/>
          <XAxis dataKey="at" minTickGap={36} fontSize={10} stroke="#778a91" axisLine={false} tickLine={false}
            tickFormatter={(value:number)=>clockText(value+sim.scenario.startHour*3600).slice(0,5)} />
          <YAxis width={55} fontSize={10} stroke="#748992" axisLine={false} tickLine={false} tickCount={4} domain={['auto','auto']}
            tickFormatter={value=>fixed(Number(value),metric==='rate'?4:0)}/>
          <Tooltip isAnimationActive={false} contentStyle={{border:'1px solid #cfdddc',borderRadius:6,fontSize:11}}
            labelFormatter={(v)=>clockText(Number(v)+sim.scenario.startHour*3600)}
            formatter={(value,label)=>[Array.isArray(value)?value.map(x=>fixed(Number(x))).join('…')+' '+unit:fixed(Number(value),metric==='rate'?4:1)+' '+unit,label]}/>
          <Area dataKey="a" name={n.id} type="monotone" stroke="#168c77" strokeWidth={2.25} fill="url(#chart-area)" connectNulls={false} isAnimationActive={false} dot={false}/>
          <Line dataKey="b" name={compare||'CO₂ IN'} type="linear" stroke="#6b8993" strokeWidth={1.4} strokeDasharray="4 4" dot={false} isAnimationActive={false}/>
          {metric==='delta'&&<Area dataKey="uncertainty" name="U" stroke="#b09953" fill="#cfb57c" fillOpacity={.28} isAnimationActive={false}/>}
        </ComposedChart>
      </ResponsiveContainer>}
    </div>
    <div className="chart-caption flex justify-between pt-[5px]"><span>{l('dataTrace')} · SIMULATED</span><span>{hold?l('paused'):l('running')} · {series.length} {lang==='vi'?'mốc':'points'}</span></div>
  </section>;
}
function HubTimeline() {
  const sim=useApp(s=>s.sim);
  const l=useLabels();
  const lang=useApp(s=>s.lang);
  const setManual=useApp(s=>s.measure);
  const [index,choose]=useState(0);
  const [id,setId]=useState('');
  const h=sim.hubs[index]??sim.hubs[0];
  const hubIndex=sim.hubs.indexOf(h);
  const nodes=sim.nodes.filter(n=>n.hub===hubIndex);
  const previous=h.previous;
  const compact=profileOf(sim).sampling.ambientChannel;
  const upcoming=h.queued??nodes.filter(n=>n.active)[(h.cursor+1)%Math.max(1,nodes.filter(n=>n.active).length)]?.id;
  const next=compact&&h.lastSource!==AMBIENT_SOURCE?AMBIENT_SOURCE:upcoming;
  const progress=h.duration?100*(h.duration-h.remaining)/h.duration:0;
  const target=nodes.some(n=>n.id===id)?id:nodes[0]?.id??'';
  return <section className="telemetry-content px-[13px] py-2.5 min-h-full overflow-auto">
    <div className="data-heading"><h2>{l('hub')}</h2><select aria-label="Measurement Hub" value={hubIndex} onChange={e=>choose(Number(e.target.value))}>{sim.hubs.map((_,i)=><option key={i} value={i}>{hubId(i)}</option>)}</select>
      <label className="check"><input type="checkbox" checked={h.manual} onChange={()=>setManual(hubIndex)}/>{l('manual')}</label>
      <select aria-label={l('selectNode')} value={target} onChange={e=>setId(e.target.value)}>{nodes.map(n=><option key={n.id}>{n.id}</option>)}</select>
      <button className="small-btn primary" disabled={!target} onClick={()=>setManual(hubIndex,target)}>{l('requestSample')}</button>
    </div>
    <div className="phase-row flex gap-1 flex-wrap mx-0 my-1.5" aria-label={l('phase')}>{phases.filter(p=>p!=='ERROR'||h.phase==='ERROR').map(p=><span className={p===h.phase?'current':''} key={p}>{p}</span>)}</div>
    <div className="phase-progress h-1 mx-0 mt-1.5 mb-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><i style={{width:progress+'%'}}/></div>
    <div className="reading-grid grid grid-cols-3 gap-[5px] mx-0 my-[5px]">
      <span>{l('selectNode')}<b>{h.selected??'—'}</b></span><span>{l('valvePosition')}<b>{h.selected?channelState(sim,hubIndex,h.selected):'CLOSED'}</b></span>
      <span>{l('duration')}<b>{h.lastCycle??'—'} s</b></span><span>{l('next')}<b>{next??'—'}</b></span>
      <span>Q / t<b>{fixed(sampleFlowFor(sim),2)} L/min · {h.remaining} s</b></span><span>{l('latest')}<b>{previous?.id??'—'}</b></span>
    </div>
    {compact&&<div className="reading-grid grid grid-cols-4 gap-[5px] mx-0 my-[5px]" data-testid="channels">
      {channels(sim,hubIndex).map(c=><span key={c.id}>{c.id} · {c.source}<b>{channelState(sim,hubIndex,c.source)}</b></span>)}
    </div>}
    {compact&&<div className="reading-grid grid grid-cols-3 gap-[5px] mx-0 my-[5px] levels">
      <span>{localized(lang,['CO₂ vào, nội suy','Inlet CO₂, interpolated'])}<b>{fixed(previous?.correctedIn)} ppm</b></span><span>{localized(lang,['CO₂ ra','Outlet CO₂'])} {previous?.nodeId}<b>{fixed(previous?.correctedOut)} ppm</b></span>
      <span>ΔCO₂ ± U<b>{fixed(previous?.delta)} ± {fixed(previous?.uncertainty)} ppm</b></span><span>{localized(lang,['Khí nền thay đổi','Ambient drift'])}<b>{fixed(previous?.reference?.driftPpm,0)} ppm</b></span>
      <span>{l('measurementQuality')}<b>{previous?previous.quantified?'VALID':'NQ':'—'}</b></span>
      <span>R CO₂<b>{!previous?'—':!previous.quantified?'NQ':previous.reportedRate===null?localized(lang,['Chưa đo lưu lượng','Flow not measured']):fixed(previous.reportedRate,4)+' g/h'}</b></span>
    </div>}
    {compact&&<EnvironmentPanel sim={sim}/>}
    {compact&&<SessionTable sim={sim}/>}
    {!compact&&<div className="reading-grid grid grid-cols-3 gap-[5px] mx-0 my-[5px] levels">
      <span>CO₂ IN ideal<b>{fixed(previous?.idealIn)} ppm</b></span><span>CO₂ OUT observed<b>{fixed(previous?.observedOut)} ppm</b></span>
      <span>CO₂ OUT corrected<b>{fixed(previous?.correctedOut)} ppm</b></span><span>ΔCO₂ ± U<b>{fixed(previous?.delta)} ± {fixed(previous?.uncertainty)} ppm</b></span>
      <span>R CO₂<b>{previous?previous.reportedRate===null?'NQ':fixed(previous.reportedRate,4)+' g/h':'—'}</b></span>
      <span>O₂ (v/v)<b>{previous?previous.oxygen===null?'NQ':fixed(previous.oxygen,3)+'%':'—'}</b></span>
    </div>}
    {previous&&<p className="tiny-heading flex items-center gap-1.5 uppercase">{previous.flags.join(' · ')||'VALID'} · {previous.cal}</p>}
  </section>;
}
const eventTypes=['scenario','phase','measurement','maintenance','configuration','alert','recovery','command','telemetry'] as const;
function EventPanel() {
  const l=useLabels();
  const sim=useApp(s=>s.sim);
  const [type,setType]=useState<EventKind|'all'>('all');
  const events=type==='all'?sim.events:sim.events.filter(e=>e.kind===type);
  return <section className="telemetry-content px-[13px] py-2.5 min-h-full overflow-auto">
    <div className="data-heading"><h2>{l('events')}</h2>
      <select aria-label={l('events')} value={type} onChange={e=>setType(e.target.value as EventKind|'all')}><option value="all">{l('allEvents')}</option>{eventTypes.map(k=><option key={k}>{k}</option>)}</select>
      <button className="small-btn" onClick={()=>download('events.json',{source:'SIMULATED',events})}><Download size={14}/>{l('historyExport')}</button>
    </div>
    {!events.length&&<p className="muted">{l('noEvents')}</p>}
    <ol className="events-list">{events.slice(0,120).map(e=><li key={e.id}><time>{clockText(e.at+sim.scenario.startHour*3600)}</time><span className="mono">{e.kind.toUpperCase()}</span><b>{e.code}</b><span>{e.nodeId??'—'}</span><small>{e.related??e.id}</small></li>)}</ol>
  </section>;
}
function Json({value}:{value:unknown}) {
  const lines=(JSON.stringify(value,null,2)??'null').split('\n');
  return <pre className="json overflow-auto p-2.5 max-h-68">{lines.map((line,i)=>{
    const key=line.match(/^(\s*)("[^"]+")(:.*)$/);
    return <div key={i}>{key?<>{key[1]}<b>{key[2]}</b>{key[3]}</>:line}</div>;
  })}</pre>;
}
function Api() {
  const s=useApp(a=>a.sim);
  const id=useApp(a=>a.selectedNode);
  const n=s.nodes.find(n=>n.id===id)??s.nodes[0];
  const l=useLabels();
  const [kind,setKind]=useState<Endpoint>('telemetry');
  const [event,setEvent]=useState('');
  const [copied,setCopied]=useState(false);
  const [frozen,setFrozen]=useState<ReturnType<typeof runMock>|null>(null);
  const [tab,setTab]=useState<'request'|'response'|'schema'|'headers'|'curl'>('request');
  const e=s.events.find(e=>e.id===event);
  const result=frozen??runMock(s,kind,n.id,inputFor(s,kind,n.id,e),e);
  const [request, setRequest]=useState('');
  const copy=async()=>{
    const raw=JSON.stringify(tab==='request'?result.request:tab==='response'?result.response:tab==='headers'?result.headers:result.json_schema,null,2);
    try{await navigator.clipboard.writeText(raw);setCopied(true);window.setTimeout(()=>setCopied(false),800);}
    catch{download('mock-'+kind+'.json',raw);}
  };
  const curl='curl -X '+result.method+' "https://simulated.invalid'+result.route+'" -H "X-Source: SIMULATED"'+(result.method==='POST'?" -d '"+JSON.stringify(result.request).replace(/'/g,"'\\''")+"'":'');
  return <section className="telemetry-content px-[13px] py-2.5 min-h-full overflow-auto">
    <div className="data-heading"><h2>{l('apiLabel')}</h2>
      <select aria-label={l('endpoint')} value={kind} onChange={e=>{setKind(e.target.value as Endpoint);setFrozen(null);setRequest('');}}>{endpoints.map(k=><option key={k}>{k}</option>)}</select>
      <select aria-label={l('events')} value={event} onChange={e=>{setEvent(e.target.value);setFrozen(null);}}><option value="">{l('now')}</option>{s.events.slice(0,35).map(e=><option value={e.id} key={e.id}>{e.id} {e.code}</option>)}</select>
      <button className="small-btn" onClick={()=>{
        let body:unknown=inputFor(s,kind,n.id,e);
        if(request.trim()) {try{body=JSON.parse(request);}catch{body=request;}}
        setFrozen(runMock(s,kind,n.id,body,e));
      }}><Repeat2 size={13}/>{l('replay')}</button>
      <button className="small-btn" onClick={()=>setFrozen(null)}>{l('now')}</button>
    </div>
    <div className="api-route flex gap-[5px] items-center flex-wrap p-1.5 mb-[7px]"><b>{result.method}</b><code>{result.route}</code><span className={result.status>=400?'error':'success'}>{result.status}</span><small>{result.contract} · {result.duration_ms} ms · {result.requestId} · {result.timestamp}</small></div>
    <div className="data-heading">
      <nav className="segmented">{(['request','response','schema','headers','curl'] as const).map(key=><button key={key} className={tab===key?'active':''} onClick={()=>setTab(key)}>{l(key)}</button>)}</nav>
      <button className="small-btn" onClick={copy}>{copied?'✓ JSON':l('copy')}</button>
      <button className="small-btn" onClick={()=>download('mock-'+kind+'.json',result)}>{l('export')} JSON</button>
    </div>
    {tab==='request'&&<details className="request-editor"><summary>{l('request')} JSON</summary><textarea aria-label={l('request')+' JSON'} value={request} placeholder={JSON.stringify(result.request,null,2)} onChange={e=>setRequest(e.target.value)} rows={4}/></details>}
    <Json value={tab==='request'?result.request:tab==='response'?result.response:tab==='curl'?curl:tab==='headers'?{...result.headers,topic:result.topic}:result.json_schema}/>
    {result.validation.length>0&&<p role="status" className="error">{result.validation.join(' · ')}</p>}
  </section>;
}
function Alerts() {
  const l=useLabels();
  const lang=useApp(a=>a.lang);
  const s=useApp(a=>a.sim);
  const ack=useApp(a=>a.acknowledge);
  const owner=useApp(a=>a.selectedNode);
  const [rules,setRules]=useState(false);
  const [preview,setPreview]=useState(false);
  const [active,setActive]=useState(false);
  const alerts=s.alerts.filter(a=>!active||!a.recovered);
  const describe=(rule:string)=>ruleInfo[rule]?.[lang==='vi'?0:1]??rule;
  const response=(rule:string)=>ruleInfo[rule]?.[lang==='vi'?2:3]??'—';
  return <section className="telemetry-content px-[13px] py-2.5 min-h-full overflow-auto">
    <div className="data-heading"><h2>{l('alerts')}</h2>
      <button className="small-btn" aria-pressed={rules} onClick={()=>setRules(!rules)}>{l('ruleInspect')}</button>
      <button className="small-btn" aria-pressed={preview} onClick={()=>setPreview(!preview)}>{l('notification')}</button>
      <label className="check"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/>{l('now')}</label>
    </div>
    {preview&&<div className="notification-preview flex items-center gap-2 p-[7px] mb-1.5"><Bell size={18}/><span><b>AI-DBAQMS-MBN · {l('simulated')}</b><small>{alerts[0]?alerts[0].nodeId+' · '+describe(alerts[0].rule):l('noEvents')}</small></span></div>}
    {rules&&<div className="rule-grid grid grid-cols-3 gap-[5px] mb-1.5">{checks(s).filter(c=>c.nodeId===owner||c.nodeId==='LOCAL').map(c=><div key={c.rule+c.nodeId}>
      <span className={c.status!=='VALID'?'muted':c.trip?'error':'success'}>{c.rule} · {c.status!=='VALID'?localized(lang,availabilityText[c.status]):c.trip?'TRIGGER':'CLEAR'}</span><b>{describe(c.rule)}</b><small>{c.value} · Δt {c.delay}s · {response(c.rule)}</small>
    </div>)}</div>}
    {!alerts.length&&<p className="muted">{l('noEvents')}</p>}
    <ol className="alert-list">{alerts.slice(0,45).map(a=><li key={a.id}>
      <span className={'alert-severity '+a.severity}>{a.severity.toUpperCase()}</span><div>
        <b>{a.rule} · {describe(a.rule)} · {a.nodeId}</b>
        <small>{timestamp(s,a.at).slice(11,19)} · {a.value} · {response(a.rule)} {a.evidence.length?' / '+a.evidence.join(', '):''}</small>
      </div>
      {a.recovered?<span>{l('recovered')}</span>:<div className="button-row"><button className="small-btn" disabled={a.acknowledged} onClick={()=>ack(a.id,false)}>{l('ack')}</button><button className="small-btn" onClick={()=>ack(a.id,true)}>{l('resolve')}</button></div>}
    </li>)}</ol>
  </section>;
}
function Budget() {
  const l=useLabels();
  const s=useApp(a=>a.sim);
  const out=bom(s.parts,s.nodes.length,s.hubs.length,s.pmEnabled);
  return <section className="telemetry-content px-[13px] py-2.5 min-h-full overflow-auto">
    <div className="data-heading"><h2>{l('bom')}</h2>
      <button className="small-btn" onClick={()=>download('bom.csv',csv([[l('subsystem'),l('name'),l('quantity'),l('unitCost'),l('subtotal')],...out.rows.map(r=>[r.group,r.item.name,r.quantity,r.item.cost,r.subtotal])]),'text/csv')}><Download size={13}/>CSV</button>
      <button className="small-btn" onClick={()=>download('hardware-config.json',{source:'SIMULATED',parts:s.parts,nodes:s.nodes.length,hubs:s.hubs.length,pmEnabled:s.pmEnabled,estimate_vnd:out.total})}>JSON</button>
    </div>
    <div className="reading-grid grid grid-cols-3 gap-[5px] mx-0 my-[5px]">
      <span>{l('total')}<b>{currency(out.total)}</b></span><span>{l('remaining')}<b>{currency(budget-out.total)}</b></span>
      <span>Bio-Node / 1<b>{currency(out.perNode)}</b></span><span>{l('shared')}<b>{currency(out.shared)}</b></span>
      <span>{l('dedicated')}<b>{currency(out.dedicated)}</b></span>
      <span>PM / HEPA<b>{currency(out.groupTotals.PM??0)}</b></span>
    </div>
    <p className="muted">{l('budgetNote')}</p>
    <table className="bom-table border-collapse w-full mx-0 my-[7px]"><thead><tr><th>{l('name')}</th><th>{l('subsystem')}</th><th>{l('quantity')}</th><th>{l('unitCost')}</th><th>{l('subtotal')}</th></tr></thead>
      <tbody>{out.rows.map(r=><tr key={r.item.id}><td>{r.item.name}{r.optional?' ◇':''}</td><td>{r.group}</td><td>{r.quantity}</td><td>{currency(r.item.cost)}</td><td>{currency(r.subtotal)}</td></tr>)}</tbody>
    </table>
  </section>;
}
export function Telemetry() {
  const l=useLabels();
  const s=useApp(a=>a.sim);
  const tab=useApp(a=>a.bottomTab);
  const toggle=useApp(a=>a.timeline);
  const set=useApp(a=>a.set);
  const active=s.alerts.filter(a=>!a.recovered&&a.severity!=='info').length;
  return <section className={'telemetry flex flex-col overflow-hidden min-h-0 '+(!toggle?'telemetry-closed':'')} aria-label={l('charts')}>
    <div className="telemetry-tabs h-[39px] min-h-[39px] flex items-stretch overflow-auto px-2.5 py-0 gap-px">
      {([['charts',Activity],['hub',Radio],['events',Clock3],['api',Code2],['alerts',Bell],['bom',Receipt]] as const).map(([key,Icon])=>
        <button key={key} onClick={()=>{set('bottomTab',key);set('timeline',true);}} aria-pressed={tab===key&&toggle} className={tab===key&&toggle?'active':''}>
          <Icon size={15}/><span>{l(key)}</span>{key==='alerts'&&active>0&&<i>{active}</i>}
        </button>)}
      <div className="telemetry-status flex-1 flex items-center gap-[5px] min-w-[9px] justify-end whitespace-nowrap">{tab==='charts'&&<><ListChecks size={13}/><span>{fixed(reportedAmbient(s),0)} ppm</span></>}</div>
      <button className="icon-btn" onClick={()=>set('timeline',!toggle)} aria-expanded={toggle} aria-label={toggle?l('hide'):l('expand')}>{toggle?<ChevronDown size={17}/>:<ChevronUp size={17}/>}</button>
    </div>
    {toggle&&<div className="telemetry-body h-full flex-1 min-h-0">{tab==='charts'?<Chart/>:tab==='hub'?<HubTimeline/>:tab==='events'?<EventPanel/>:tab==='api'?<Api/>:tab==='alerts'?<Alerts/>:profileOf(s).layout?<ProfileBudget sim={s}/>:<Budget/>}</div>}
  </section>;
}
