import { localized, type Lang, type Pair } from '../domain/config';
import type { Availability, Observation } from '../domain/observations';
import { useApp } from './store';

const copy = {
  brand:['AI-DBAQMS-MBN','AI-DBAQMS-MBN'],subbrand:['PHÒNG MÔ PHỎNG KỸ THUẬT','ENGINEERING SIMULATION LAB'],
  simulation:['MÔ PHỎNG','SIMULATION'],simulated:['Dữ liệu mô phỏng','Simulated data'],run:['Chạy','Run'],pause:['Tạm dừng','Pause'],running:['Đang chạy','Running'],paused:['Đang dừng','Paused'],
  step:['Tiến một bước','Step forward'],restart:['Khởi động lại kịch bản','Restart scenario'],settings:['Cài đặt','Settings'],fullscreen:['Toàn màn hình','Fullscreen'],
  workspace:['Không gian làm việc','Workspace'],navigation:['Kiến trúc hệ thống','System architecture'],components:['Linh kiện','Components'],tree:['Cấu trúc hệ thống','System tree'],
  system:['Hệ thống','System'],layers:['Hiển thị lớp','Visibility layers'],scenario:['Kịch bản','Scenarios'],catalog:['Danh mục phần cứng','Hardware catalog'],
  inspector:['Bảng thông tin','Inspector'],component:['Chi tiết','Component'],controls:['Điều kiện','Conditions'],maintenance:['Bảo trì','Maintenance'],agent:['Tác nhân AI','AI agent'],
  openPartDetails:['Mở chi tiết bộ phận','Open part details'],returnPart:['Lắp lại bộ phận','Return part'],
  node:['Nút sinh học','Bio-Node'],blank:['Đối chứng','Control'],algae:['Bình nuôi tảo','Culture vessel'],online:['Đang hoạt động','Active'],standby:['Chờ có duy trì sục','Standby with aeration'],offline:['Mất kết nối','Offline'],sharedHub:['Trạm đo dùng chung','Shared Measurement Hub'],dryBranch:['Lọc hạt khô','Dry particle filter'],
  status:['Trạng thái','Status'],overview:['Tổng quan','Overview'],enabled:['Đang bật','Enabled'],optional:['Tùy chọn','Optional'],disabled:['Đang tắt','Disabled'],
  scene:['Mô hình kỹ thuật 3D','3D engineering model'],liveModel:['MÔ HÌNH TRỰC QUAN','LIVE ASSEMBLY'],assemblyTitle:['Mô hình lắp ráp','System assembly'],
  legendAir:['Đường sục / xả','Aeration / exhaust'],legendGas:['Nhánh lấy mẫu','Sampling branch'],legendLiquid:['Dịch nuôi','Culture medium'],
  assembled:['Lắp ráp','Assembled'],exploded:['Tách cụm','Exploded'],transparent:['Vỏ trong suốt','Transparent housing'],xray:['X-quang','X-ray'],
  section:['Mặt cắt','Cross-section'],airflow:['Dòng khí','Airflow'],biology:['Sinh học','Biological view'],gas:['Đo khí','Gas measurements'],electronics:['Điện tử','Electronics'],isolated:['Cô lập','Isolate'],view:['Chế độ xem','View mode'],
  iso:['Trục đo','Isometric'],front:['Mặt trước','Front'],rear:['Mặt sau','Rear'],side:['Mặt bên','Side'],top:['Nhìn từ trên','Top'],fit:['Vừa toàn hệ thống','Fit system'],focus:['Đến bộ phận','Focus assembly'],
  ortho:['Chiếu trực giao','Orthographic'],rotate:['Xoay trình diễn','Presentation rotation'],quality:['Chất lượng đồ họa','Rendering quality'],low:['Thấp','Low'],medium:['Trung bình','Medium'],high:['Cao','High'],auto:['Tự động','Automatic'],reduced:['Giảm hiệu ứng chuyển động','Reduce motion'],shadows:['Đổ bóng','Shadows'],language:['Ngôn ngữ','Language'],
  close:['Đóng','Close'],expand:['Mở rộng','Expand'],hide:['Thu gọn','Collapse'],collapseNav:['Thu gọn bảng trái','Collapse left panel'],collapseInspector:['Thu gọn bảng phải','Collapse right panel'],
  fitNode:['Vừa cụm đã chọn','Fit selected assembly'],rotateHint:['Kéo để xoay · Cuộn để thu phóng','Drag to orbit · Scroll to zoom'],fallback:['Sơ đồ kỹ thuật 2D','2D engineering diagram'],
  explodedLabel:['Mức tách cụm','Explosion amount'],assemble:['Tự lắp','Auto assemble'],disassemble:['Tự tách','Auto disassemble'],
  all:['Hiện tất cả','Show all'],none:['Ẩn tất cả','Hide all'],reset:['Đặt lại','Reset'],fluids:['Đường khí và dịch','Fluids'],circuits:['Mạch điện','Electronics'],instruments:['Dụng cụ đo','Instrumentation'],
  containers:['Vỏ bình','Containers'],liquid:['Dịch nuôi','Culture liquid'],biomass:['Sinh khối tảo','Biomass'],sampling:['Đường ống lấy mẫu','Sampling lines'],water:['Tuần hoàn tùy chọn','Optional recirculation'],pumps:['Bơm','Pumps'],valves:['Van','Valves'],sensors:['Cảm biến','Sensors'],wiring:['Dây dẫn','Wiring'],led:['Đèn LED','LED lighting'],filters:['Bộ lọc','Filters'],labels:['Nhãn','Labels'],dimensions:['Kích thước và dung tích','Dimensions and volume'],annotations:['Chú thích','Annotations'],particles:['Hạt và bọt khí','Particles'],support:['Khung và giá đỡ','Support structures'],grid:['Lưới kỹ thuật','Engineering grid'],
  chooseScenario:['Chọn kịch bản','Choose scenario'],applyScenario:['Nạp kịch bản','Load scenario'],saveScenario:['Lưu cấu hình đang chạy','Save current setup'],
  import:['Nhập JSON','Import JSON'],export:['Xuất','Export'],invalidScenario:['Tệp cấu hình không hợp lệ.','Invalid scenario file.'],profileName:['Tên kịch bản','Scenario name'],
  configNote:['Ba bình và một Hub là cấu hình nghiên cứu. Quy mô khác dùng để minh họa.','Three vessels and one Hub are the research configuration. Other sizes are illustrative.'],
  network:['Quy mô mạng','Network scale'],hubs:['Số Hub','Hub count'],assignment:['Hub được gán','Assigned Hub'],standbyToggle:['Chuyển chế độ nút','Toggle node mode'],addNode:['Thêm Bio-Node','Add Bio-Node'],removeNode:['Bỏ Bio-Node','Remove Bio-Node'],jump:['Đến nút','Go to node'],
  sampleOpen:['Van đang mở','Sampling valve open'],sampleClosed:['Nhánh đã đóng','Sampling branch closed'],
  name:['Tên','Name'],identifier:['Định danh','Identifier'],manufacturer:['Nhà sản xuất','Manufacturer'],reference:['Tham chiếu hồ sơ','Research reference'],function:['Chức năng','Function'],voltage:['Điện áp','Voltage'],protocol:['Giao tiếp','Protocol'],range:['Dải đo / kích thước','Range / size'],cost:['Chi phí minh họa','Illustrative cost'],limitations:['Giới hạn','Limitations'], unknown:['Chưa xác minh','Unverified'],datasheet:['Datasheet','Datasheet'],connections:['Kết nối','Connections'],replace:['Thay linh kiện','Replace component'], replaceApply:['Áp dụng cấu hình','Apply selection'],compatibility:['Kiểm tra tương thích','Compatibility check'],nodeHealth:['Sinh học','Biological state'],hardwareHealth:['Thiết bị','Hardware state'],measurementQuality:['Chất lượng đo','Measurement quality'],maintenanceUrgency:['Mức ưu tiên bảo trì','Maintenance urgency'],
  shortcuts:['Bàn phím 0–3 để đổi góc nhìn','Keys 0–3 change camera view'],
  vesselVolume:['Thể tích dịch','Liquid volume'],flowRate:['Lưu lượng sục','Aeration flow'],bioDensity:['Mật độ sinh khối','Biomass density'],airTemp:['Nhiệt độ khí','Air temperature'],
  hours:['giờ','hours'],days:['ngày','days'],minutes:['phút','minutes'],day:['Ngày','Day'],clock:['Đồng hồ mô phỏng','Simulation clock'],
  air:['Môi trường khí','Air environment'],culture:['Nuôi và chiếu sáng','Culture and lighting'],pm:['Nhánh lọc PM','Particulate branch'],advanced:['Hiện thông số nâng cao','Show advanced parameters'],
  limits:['Khoảng tham chiếu minh họa','Illustrative reference range'],warnRange:['Ngoài khoảng minh họa','Outside illustrative range'],room:['Cân bằng khối lượng phòng','Room mass balance'],roomHint:['Mô hình phòng trộn đều, có thông gió và nguồn giả lập.','Well-mixed room model with ventilation and simulated sources.'],
  action:['Thao tác','Action'],apply:['Áp dụng','Apply'],waterAction:['Bổ sung nước','Replenish water'],mediumAction:['Thay một phần môi trường','Partial medium replacement'],harvestAction:['Thu hoạch sinh khối','Harvest biomass'],replaceAction:['Thay toàn bộ mẻ tảo','Replace culture'],batchAction:['Tạo mẻ mới','New batch'],cleanAction:['Vệ sinh bình','Clean vessel'],inspectAction:['Kiểm tra nhiễm bẩn','Inspect contamination'],filterAction:['Thay lõi lọc','Replace air filter'],calibrateAction:['Hiệu chuẩn cảm biến','Calibrate sensors'],repairAction:['Sửa bơm','Repair pump'],hardwareAction:['Thay thiết bị lỗi','Replace failed hardware'],
  estimation:['Ước tính bảo trì mô phỏng','Simulated maintenance estimate'],estimateNote:['Ước lượng minh họa từ các giả định chưa hiệu chỉnh trên mẻ thực.','Illustrative heuristics without actual batch calibration.'],unknownETA:['Chưa đủ dữ liệu','Insufficient evidence'],due:['Đến hạn','Due'],
  charts:['Dữ liệu theo thời gian','Time-series data'],hub:['Chu kỳ Hub','Hub cycle'],events:['Nhật ký','Event timeline'],api:['API mô phỏng','Mock API'],alerts:['Cảnh báo','Alerts'],bom:['Dự toán BOM','Estimated BOM'],timeWindow:['Khoảng thời gian','Time range'],compare:['Nút đối chiếu','Compare node'],noCompare:['Không chọn','None'],
  noSamples:['Chưa có mẫu định lượng trong khoảng này.','No quantified samples in this time window.'],samplePending:['Chờ phiên đo','Waiting for measurement'],dataTrace:['Nguồn dữ liệu','Data source'],latest:['Mẫu gần nhất','Latest sample'],next:['Nút kế tiếp','Next node'], manual:['Lấy mẫu thủ công','Manual sampling'],requestSample:['Yêu cầu lấy mẫu','Request sample'],valvePosition:['Trạng thái van','Valve position'],
  duration:['Thời lượng chu kỳ','Cycle duration'],phase:['Pha','Phase'],autoMode:['Chế độ tự động','Automatic mode'],
  apiLabel:['Kiểm tra hợp đồng cục bộ','Inspect local contracts'],endpoint:['Endpoint','Endpoint'],replay:['Chạy lại yêu cầu','Replay request'],copy:['Sao chép JSON','Copy JSON'],request:['Dữ liệu gửi','Request'],response:['Phản hồi','Response'],schema:['Schema','Schema'],headers:['Header / MQTT','Headers / MQTT'],historyExport:['Xuất nhật ký','Export event history'],curl:['cURL minh họa','Illustrative cURL'],allEvents:['Mọi nhóm sự kiện','All event groups'],noEvents:['Chưa có sự kiện.','No events yet.'],
  now:['Hiện tại','Current'],evidence:['Bằng chứng','Evidence'],ack:['Đã xem','Acknowledge'],resolve:['Mô phỏng xử lý','Simulate resolution'],recovered:['Đã phục hồi','Recovered'],ruleInspect:['Điều kiện quy tắc','Rule inspection'],notification:['Xem trước thông báo','Notification preview'],
  total:['Tổng dự toán','Estimated total'],remaining:['Còn lại so với trần','Budget remaining'],shared:['Dự toán Hub dùng chung','Shared Hub estimate'],dedicated:['Giả định hai cảm biến mỗi nút','Two sensors per node comparison'],
  quantity:['SL','Qty'],unitCost:['Đơn giá','Unit cost'],subtotal:['Thành tiền','Subtotal'], subsystem:['Phân hệ','Subsystem'], budgetNote:['Dự toán VND theo hồ sơ 0.2. Giá gợi ý, chưa có báo giá.','VND allocations based on dossier 0.2. Illustrative, supplier quotes pending.'],
  viewAlert:['Mở bảng cảnh báo','Open alerts'],above:[ 'Trên giới hạn','Above limit' ],
  send:['Gửi yêu cầu','Send request'],command:['Lệnh mô phỏng','Simulated command'],approve:['Duyệt và áp dụng','Approve and apply'],reject:['Từ chối','Reject'],scripted:['Tác nhân dùng kịch bản cục bộ','Local scripted agent'],
  agentNote:['Dùng telemetry và quy tắc đã cài. Lệnh thay đổi thiết bị cần duyệt thủ công.','Uses local telemetry and rules. Configuration changes require human approval.'],
  selectPart:['Chọn linh kiện trong mô hình hoặc cây hệ thống.','Select a component in the assembly or system tree.'], selectNode:['Chọn Bio-Node','Select Bio-Node'],
  options:['Thao tác và tùy chọn','Actions and options'], simulationOnly:['NGHIÊN CỨU THĂM DÒ · SIMULATED','EXPLORATORY RESEARCH · SIMULATED'],
  research:['Hồ sơ 0.2 · EXP-07','Dossier 0.2 · EXP-07'], report:['Báo cáo','Report'], yes:['Có','Yes'], no:['Không','No'],
} satisfies Record<string,Pair>;
export type Label = keyof typeof copy;
export function useLabels() {
  const lang=useApp(s=>s.lang);
  return (key:Label)=>localized(lang,copy[key]);
}
export const fixed=(value:number|null|undefined,digits=1)=>value===null||value===undefined?'—':value.toFixed(digits);
export const availabilityText:Record<Availability,Pair>={
  VALID:['Hợp lệ','Valid'],NOT_INSTALLED:['Không lắp cảm biến','Not installed'],NOT_SUPPORTED:['Cấu hình không hỗ trợ','Not supported'],
  NOT_APPLICABLE:['Không áp dụng','Not applicable'],NOT_MEASURED:['Chưa đo','Not measured'],MISSING:['Mất dữ liệu','Missing data'],
  STALE:['Số đo đã cũ','Stale data'],INVALID:['Phép đo không hợp lệ','Invalid measurement'],
};
export function observationText(seen:Observation,lang:Lang,unit='',digits=1) {
  const state=localized(lang,availabilityText[seen.status]);
  if(seen.value===null) return state;
  const value=fixed(seen.value,digits)+(unit&&' '+unit);
  if(seen.source!=='MANUAL') return value+' · '+localized(lang,['Trực tuyến','Online']);
  const hours=(seen.age??0)/3600;
  const age=hours<1?Math.round(hours*60)+' '+localized(lang,['phút trước','min ago']):hours.toFixed(1)+' '+localized(lang,['giờ trước','h ago']);
  return [value,localized(lang,seen.stage==='INITIAL'?['Đo thủ công đầu mẻ','Manual, batch start']:['Đo thủ công','Manual measurement']),age,...(seen.status==='VALID'?[]:[state])].join(' · ');
}
export const currency=(value:number)=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0}).format(value)+' ₫';
export const clockText=(seconds:number)=>[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,Math.floor(seconds%60)].map(x=>String(x).padStart(2,'0')).join(':');
export function download(name:string,value:unknown,mime='application/json') {
  const text=typeof value==='string'?value:JSON.stringify(value,null,2);
  const url=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'}));
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=name;anchor.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function csv(rows:(string|number|null|undefined)[][]) {
  return '\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
}
