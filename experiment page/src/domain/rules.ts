import { actuated, ambientPM, biologyScore, density, flowFor, hasFault, isLight, lightFor, maintenance, manualOf, particleFilter, profileOf, record, supportOf, type Simulation } from './simulation';
import { observe, type Availability, type Observable } from './observations';
import type { Capability } from './profiles';
export type Severity='info'|'warning'|'critical';
export type Alert={id:string;rule:string;nodeId:string;at:number;value:string;severity:Severity;evidence:string[];acknowledged:boolean;recovered:boolean};
export type RuleMemory={since:number;until:number;active?:string};
type Check={rule:string;nodeId:string;value:string;trip:boolean;clear:boolean;severity:Severity;evidence?:string[];delay:number;group:'biology'|'hardware'|'measurement'|'maintenance'|'ai';status:Availability};
export const ruleInfo:Record<string,readonly [string,string,string,string]>={
  'BIO-01':['Nhiệt độ ngoài vùng','Water temperature out of range','Đối chiếu nhiệt kế','Cross-check with reference thermometer'],
  'BIO-03':['pH thấp','Low pH','Xác nhận bằng phép đo pH độc lập','Confirm with an independent pH measurement'],
  'BIO-04':['pH cao','High pH','Xác nhận bằng phép đo pH độc lập','Confirm with an independent pH measurement'],
  'BIO-06':['Thiếu ánh sáng','Low light','Kiểm tra LED trong pha sáng','Inspect LEDs during light phase'],
  'BIO-07':['Chiếu sáng quá mạnh','Excess light','Giảm độ rọi và kiểm tra lại','Reduce intensity and verify'],
  'BIO-08':['Sinh khối giảm','Declining biomass','Đối chiếu OD và nhật ký mẻ','Cross-check OD and batch log'],
  'BIO-10':['Stress mẻ nuôi','Culture stress','Kiểm tra sinh khối, điều kiện dịch và tuổi mẻ','Inspect biomass, liquid conditions and batch age'],
  'BIO-11':['Thể tích dịch thấp','Low liquid volume','Kiểm tra bay hơi và bổ sung nước','Inspect evaporation and replenish water'],
  'BIO-12':['Đến mốc bảo trì','Maintenance due','Xem lịch thao tác của mẻ','Review the node maintenance plan'],
  'DQ-01':['CO₂ ngoài dải đo','CO₂ outside range','Kiểm tra dải công bố của SKU','Check sensor specified range'],
  'DQ-02':['Thiếu dữ liệu','Missing telemetry','Kiểm tra kết nối và hồ sơ mẫu','Check connectivity and sample records'],
  'DQ-05':['Mẫu đã cũ','Stale measurement','Yêu cầu đo mới khi Hub sẵn sàng','Request a fresh sample when Hub is ready'],
  'DQ-06':['Tín hiệu cảm biến đứng','Stuck sensor signal','Đối chiếu cảm biến tham chiếu','Check against a reference sensor'],
  'DQ-08':['Hiệu chuẩn cần kiểm tra','Calibration due or drifted','Hiệu chuẩn và lưu phiên bản mới','Recalibrate and record a new revision'],
  'GAS-03':['CO₂ chưa định lượng được','CO₂ below quantification','Kiểm tra độ không đảm bảo và ghép mẫu','Check uncertainty and matched timing'],
  'GAS-04':['O₂ chưa định lượng được','O₂ below quantification','Dùng thiết bị đối chiếu nếu cần định lượng','Use a reference instrument for quantitative reporting'],
  'GAS-06':['Lưu lượng dưới ngưỡng','Low aeration flow','Kiểm tra bơm, ống và bộ lọc','Inspect pump, tubing and intake filter'],
  'GAS-07':['Lưu lượng cao','High aeration flow','Kiểm tra đường khí và giới hạn bình','Verify flow path and vessel limits'],
  'GAS-08':['Khí có nguy cơ ngưng tụ','Condensation risk','Kiểm tra bẫy ngưng tụ trước buồng đo','Inspect the condensate trap'],
  'HW-01':['Bơm ngừng','Pump stopped','Kiểm tra cấp nguồn và bơm','Check supply and pump'],
  'HW-03':['LED ngừng','LED failure','Kiểm tra driver và nguồn LED','Inspect the LED driver and supply'],
  'HW-05':['Van lấy mẫu kẹt','Sampling valve stuck','Kiểm tra van và trạng thái đường xả chính','Inspect valve and independent primary exhaust'],
  'HW-07':['Nút mất kết nối','Node offline','Kiểm tra mạng và nguồn nút','Inspect device network and power'],
  'HW-08':['Hub mất kết nối','Hub offline','Kiểm tra nguồn và kết nối Hub','Check Hub supply and network'],
  'HW-10':['Nghi rò dịch','Suspected liquid leak','Kiểm tra bình và đầu nối','Inspect vessel and fittings'],
  'HUB-02':['Xả khí cũ chưa đủ','Insufficient purge','Đánh giá thể tích chết và thời lượng purge','Review dead volume and purge time'],
  'HUB-03':['Chưa ổn định tín hiệu','Sensor not stabilized','Chờ đủ thời gian theo SKU','Wait for the relevant SKU response'],
  'HUB-06':['Khí lưu lại giữa lượt đo','Gas carryover','Kiểm tra purge và thử khí tham chiếu','Check purge and validate with reference gas'],
  'HUB-07':['Control mất điều khiển LED và bơm','Control LED and pump drive lost','Khôi phục Hub và kiểm tra sục khí của Control','Restore the Hub and check Control aeration'],
  'HUB-08':['CO₂ môi trường không đủ làm tham chiếu','Ambient CO₂ reference unreliable','Chờ khí nền ổn định rồi đo lại','Wait for stable ambient air and sample again'],
  'HW-06':['Cảm biến CO₂ của Hub không phản hồi','Hub CO₂ sensor not responding','Kiểm tra bus I²C và nguồn cảm biến','Check the I²C bus and sensor supply'],
  'PM-01':['PM2.5 nền cao','High background PM2.5','Kiểm tra nguồn hạt và nhánh lọc khô','Inspect particle sources and the dry branch'],
  'PM-02':['Lọc suy giảm','Filter degradation','Kiểm tra mép lọc và chênh áp','Inspect filter seal and pressure drop'],
  'PM-03':['Chênh áp lọc tăng','High filter pressure drop','Kiểm tra và thay lõi lọc nếu phù hợp','Inspect and replace the filter if appropriate'],
  'PM-04':['Lưu lượng lọc thấp','Low filtration airflow','Kiểm tra quạt và lọc','Check fan and filter'],
  'AI-01':['AI mô phỏng gián đoạn','Mock AI unavailable','Tiếp tục theo dõi rule engine','Use the local rule engine'],
  'AI-02':['Phản hồi AI mô phỏng sai schema','Invalid mock AI response','Xem dấu vết và từ chối áp dụng','Inspect trace and reject application'],
  'AI-05':['Đề xuất vượt giới hạn','Unsafe proposal','Từ chối và giữ hệ thống ở chế độ hiện tại','Reject and retain active configuration'],
};
type Need=Observable|Capability;
/** Data each node rule relies on. Without it the rule returns the availability status instead of a verdict. */
const needs:Partial<Record<string,Need>>={
  'BIO-01':'waterTemp','BIO-03':'ph','BIO-04':'ph','BIO-06':'light','BIO-07':'light','BIO-08':'od','BIO-10':'culture_model','BIO-11':'volume',
  'HW-01':'flow','HW-03':'light','HW-07':'controller','DQ-02':'controller','HW-10':'volume','GAS-04':'oxygen','GAS-06':'flow','GAS-07':'flow',
  'PM-01':'particulate','PM-02':'particulate','PM-03':'particulate','PM-04':'particulate',
};
const observables=['waterTemp','light','ph','flow','od','volume'];
export function checks(s:Simulation):Check[] {
  const results:Check[]=[];
  const p=s.settings;
  const hubCounts=s.hubs.map((_,i)=>s.nodes.reduce((total,n)=>total+Number(n.hub===i),0));
  const add=(rule:string,nodeId:string,value:number|string,trip:boolean,clear=!trip,severity:Severity='warning',group:Check['group']='biology',delay=0,evidence?:string[])=>{
    const need=needs[rule];
    const node=need&&s.nodes.find(n=>n.id===nodeId);
    let status:Availability='VALID';
    if(need&&s.hardwareProfile!=='standard') {
      if(node&&observables.includes(need)) {
        const seen=observe(s,node,need as Observable);
        status=seen.status;
        if(seen.source==='MANUAL'&&seen.evidence) evidence=[seen.evidence];
      } else {
        const support=supportOf(s,node||s.nodes[0],need as Capability);
        if(support!=='ONLINE'&&support!=='HUB') status=support==='MANUAL'?'NOT_MEASURED':support;
      }
    }
    // An unavailable rule neither trips nor clears, so it cannot hide an alert or report a pass.
    if(status!=='VALID') {results.push({rule,nodeId,value:status,trip:false,clear:false,severity,group,delay,evidence,status});return;}
    results.push({status,rule,nodeId,value:typeof value==='number'?String(Number(value.toFixed(2))):value,trip,clear,severity,group,delay,evidence});
  };
  for(const n of s.nodes) {
    const id=n.id;
    const first=id==='BN-001';
    const m=s.measurements[id];
    const seenFlow=observe(s,n,'flow');
    const air=seenFlow.value??flowFor(s,n);
    const manualAir=seenFlow.source==='MANUAL';
    const light=lightFor(s,n);
    const ph=observe(s,n,'ph').value??n.ph;
    const ratio=n.volume/p.liquidVolume;
    const offline=hasFault(s,'shared',String(n.hub))&&n.hub===0 || first&&hasFault(s,'offline',id);
    add('HW-07',id,offline?'offline':'online',offline,!offline,'critical','hardware');
    add('DQ-02',id,offline?'missing':'available',offline,!offline,'warning','measurement');
    add('HW-01',id,air,manualAir?air<=0:first&&hasFault(s,'pump',id),air>=.35,'critical','hardware');
    add('HW-03',id,light,first&&hasFault(s,'led',id),!hasFault(s,'led',id),'critical','hardware');
    add('HW-05',id,first&&hasFault(s,'valve',id)?'stuck':'in-range',first&&hasFault(s,'valve',id),!hasFault(s,'valve',id),'critical','hardware');
    add('HW-10',id,ratio,first&&hasFault(s,'leak',id),!hasFault(s,'leak',id),'critical','hardware');
    add('GAS-06',id,air,n.active&&air<.42,air>.53||!n.active,'warning','hardware');
    const requested=manualAir?air:totalExpected(s,id);
    add('GAS-07',id,requested,n.active&&requested>1.8,requested<1.6||!n.active,'warning','hardware');
    add('BIO-11',id,ratio,ratio<.75,ratio>.83,'warning','maintenance');
    if(!n.blank&&!offline){
      add('BIO-01',id,p.waterTemp,p.waterTemp<19||p.waterTemp>33,p.waterTemp>20&&p.waterTemp<31,'warning','biology',30);
      add('BIO-03',id,ph,ph<6,ph>6.25,'warning','biology',30);
      add('BIO-04',id,ph,ph>8.5,ph<8.25,'warning','biology',30);
      add('BIO-06',id,light,isLight(s)&&light<850,!isLight(s)||light>1000,'warning','biology',30);
      add('BIO-07',id,light,light>6800,light<6200,'warning','biology',30);
      const score=biologyScore(s,n)??100;
      add('BIO-10',id,score,score<60,score>68,'warning','biology',60);
      const [od,olderOd]=manualOf(s,n,'od').filter(r=>r.quality==='VALID');
      if(profileOf(s).layout) {
        if(od&&!olderOd) results.push({rule:'BIO-08',nodeId:id,value:'NOT_MEASURED',trip:false,clear:false,severity:'warning',group:'biology',delay:0,status:'NOT_MEASURED'});
        else add('BIO-08',id,od?.value??0,!!od&&od.value<olderOd.value*.86,!!od&&od.value>olderOd.value*.93,'warning','biology',0);
      } else add('BIO-08',id,density(n),s.clock>86400&&density(n)<n.previousDensity*.86,density(n)>n.previousDensity*.93,'warning','biology',600);
      add('BIO-12',id,n.age,maintenance(s,n).some(m=>m.key==='replace'&&m.hours===0),n.age<23,'info','maintenance',60);
    }
    if(m) {
      const flag=(f:typeof m.flags[number])=>m.flags.includes(f);
      add('DQ-01',id,m.idealIn,flag('OUT_OF_RANGE'),!flag('OUT_OF_RANGE'),'warning','measurement',0,[m.id]);
      add('GAS-03',id,m.delta??'—',flag('BELOW_QUANTIFICATION'),!flag('BELOW_QUANTIFICATION'),'info','measurement',0,[m.id]);
      add('GAS-04',id,'NQ',flag('O2_UNRESOLVED'),!flag('O2_UNRESOLVED'),'info','measurement',0,[m.id]);
      add('HUB-02',id,p.purge,flag('PURGE_SHORT'),!flag('PURGE_SHORT'),'warning','measurement',0,[m.id]);
      add('HUB-03',id,p.stabilize,flag('UNSTABLE'),!flag('UNSTABLE'),'warning','measurement',0,[m.id]);
      add('HUB-06',id,m.delta??'—',flag('CARRYOVER'),!flag('CARRYOVER'),'warning','measurement',0,[m.id]);
      if(m.reference) {
        const unreliable=flag('AMBIENT_UNSTABLE')||flag('REFERENCE_MISSING');
        add('HUB-08',id,m.reference.driftPpm??'—',unreliable,!unreliable,'warning','measurement',0,[m.id]);
      }
    }
    add('DQ-05',id,m?s.clock-m.time:s.clock,n.active&&(m?s.clock-m.time:s.clock)>Math.max(1200,profileOf(s).monitoring.sessionSeconds*hubCounts[n.hub]),m!==undefined&&s.clock-m.time<(profileOf(s).layout?1080:720),'warning','measurement');
    if(n.blank&&profileOf(s).controlDriver==='hub') add('HUB-07',id,actuated(s,n)?'driven':'lost',!actuated(s,n),actuated(s,n),'critical','hardware');
  }
  for(let i=0;i<s.hubs.length;i++) {
    const id='HUB-'+String(i+1).padStart(2,'0');
    const offline=hasFault(s,'hub',String(i))||(i===0&&hasFault(s,'shared',String(i)));
    add('HW-08',id,s.hubs[i].phase,offline,!offline,'critical','hardware');
    add('DQ-08',id,s.calibration,hasFault(s,'drift')||s.clock-s.calibratedAt>14*86400,!hasFault(s,'drift')&&s.clock-s.calibratedAt<14*86400,'warning','measurement');
    add('DQ-06',id,hasFault(s,'stuck')?'stuck':'normal',hasFault(s,'stuck'),!hasFault(s,'stuck'),'warning','measurement');
    add('HW-06',id,hasFault(s,'sensor',String(i))?'timeout':'online',hasFault(s,'sensor',String(i)),!hasFault(s,'sensor',String(i)),'critical','hardware');
    add('GAS-08',id,p.humidity,p.humidity>90,p.humidity<85,'warning','measurement');
  }
  const pm=particleFilter(s);
  add('PM-01','PM',ambientPM(s),ambientPM(s)>55,ambientPM(s)<48,'warning','hardware');
  add('PM-02','PM',pm.effectiveness,s.pmEnabled&&pm.effectiveness<.56,!s.pmEnabled||pm.effectiveness>.63,'warning','maintenance');
  add('PM-03','PM',pm.drop,s.pmEnabled&&s.filterLoad>82,!s.pmEnabled||s.filterLoad<70,'critical','maintenance');
  add('PM-04','PM',pm.flow,s.pmEnabled&&pm.flow<Math.min(25,p.dryFlow*.36),!s.pmEnabled||pm.flow>=Math.min(29,p.dryFlow*.42),'warning','maintenance');
  add('AI-01','LOCAL',hasFault(s,'ai')?'offline':'online',hasFault(s,'ai'),!hasFault(s,'ai'),'warning','ai');
  add('AI-02','LOCAL',hasFault(s,'invalid')?'invalid':'valid',hasFault(s,'invalid'),!hasFault(s,'invalid'),'warning','ai');
  return results;
}
function totalExpected(s:Simulation,id:string) {return s.overrides[id]?.flow??s.settings.flow;}
export function evaluate(s:Simulation) {
  for(const check of checks(s)) {
    const key=check.rule+':'+check.nodeId;
    let mem=s.memory[key];
    if(!mem&&!check.trip) continue;
    if(!mem) {mem={since:-1,until:0};s.memory[key]=mem;}
    if(check.trip) {
      if(mem.since<0) mem.since=s.clock;
      if(!mem.active&&s.clock-mem.since>=check.delay&&s.clock>=mem.until) {
        const id=record(s,'alert',check.rule,check.nodeId);
        mem.active=id;
        s.alerts.unshift({id,rule:check.rule,nodeId:check.nodeId,at:s.clock,value:check.value,severity:check.severity,evidence:check.evidence??[],acknowledged:false,recovered:false});
      }
    } else if(check.clear) {
      mem.since=-1;
      if(mem.active) {
        const alert=s.alerts.find(a=>a.id===mem.active);
        if(alert) alert.recovered=true;
        record(s,'recovery',check.rule,check.nodeId,mem.active);
        mem.active=undefined;mem.until=s.clock+120;
      }
    }
  }
  if(s.alerts.length>240) s.alerts.length=240;
}
