import type { Pair } from '../domain/config';
import type { Slot } from '../domain/hardware';
import type { ProfileId } from '../domain/profiles';
import { hardwareProfiles, nodeParts, hubParts, pmParts } from '../domain/profiles';
import { AMBIENT_SOURCE, type Simulation } from '../domain/simulation';
import type { Layer } from '../app/store';
type Item={name:Pair; description:Pair; layer:Layer; slot?:Slot; source:string; inOut?:string};
const item=(name:Pair,description:Pair,layer:Layer, source:string,slot?:Slot,inOut?:string):Item=>({name,description,layer,source,slot,inOut});
export const parts:Record<string,Item>={
  overview:item(['Bio-Node','Bio-Node'],['Bình nuôi và các thiết bị giám sát tại chỗ.','Culture vessel and its local instrumentation.'],'containers','01.03–01.04 / Ch. 02–03'),
  frame:item(['Khung và chân đế','Frame and platform'],['Giữ bình, cụm chiếu sáng và dây nguồn.','Supports the vessel, LED tower and wiring.'],'support','02.16 / 02.25','enclosure'),
  vessel:item(['Bình phản ứng quang sinh học','Photobioreactor vessel'],['Bình trong suốt; dùng cùng hình học cho hai bình nuôi và đối chứng.','Transparent vessel with matching geometry for culture and blank.'],'containers','02.25 / 03.04','vessel','Ambient → culture → exhaust'),
  lid:item(['Nắp và cổng bảo trì','Cover and maintenance ports'],['Nắp tháo được và cổng lấy mẫu dịch.','Removable cap and liquid sample ports.'],'containers','02.25 / 02.27'),
  headspace:item(['Khoang khí','Headspace'],['Khoang khí phía trên mực dịch, có đường xả độc lập.','Gas space above the liquid with independent exhaust.'],'annotations','02.25 / 04.01'),
  liquid:item(['Môi trường nuôi','Culture medium'],['Mức dịch và độ đậm minh họa phụ thuộc trạng thái mô phỏng.','Illustrative level and optical density follow simulation state.'],'liquid','03.02–03.08'),
  diffuser:item(['Đá sủi','Diffuser'],['Phân tán khí cấp vào dịch.','Disperses aeration gas into the medium.'],'airflow','02.26'),
  intake:item(['Đầu cấp khí có lọc','Protected air intake'],['Cấp khí qua lọc khô, bơm và chống chảy ngược.','Supplies air through a dry inlet, pump and check valve.'],'airflow','01.03 / 02.23'),
  exhaust:item(['Đường xả chính','Primary exhaust'],['Đường xả độc lập, luôn thông khi Hub chuyển van.','Independent vent that stays open during sampling.'],'airflow','01.03 / 02.27'),
  sampleLine:item(['Nhánh lấy mẫu','Sampling branch'],['Tee trên đường khí ra dẫn về van thường đóng tại Hub.','Outlet tee routes samples to a normally closed Hub valve.'],'sampling','02.12 / EXP-01'),
  check:item(['Van một chiều','Check valve'],['Giảm khả năng chảy ngược về bơm.','Reduces backflow toward the aeration pump.'],'valves','02.25'),
  pump:item(['Bơm sục khí','Aeration pump'],['Duy trì sục khí độc lập theo từng bình.','Maintains independent aeration for each vessel.'],'pumps','02.13 / 04.01','pump','12 V / DC output'),
  flow:item(['Lưu lượng kế','Flow meter'],['Ghi lưu lượng thực dùng để tính tốc độ khối lượng.','Measures actual flow for the gas-mass calculation.'],'sensors','02.17 / EXP-05','flow'),
  temperature:item(['Đầu dò nhiệt độ','Temperature probe'],['Theo dõi nhiệt độ dịch và nhận dạng cảm biến.','Tracks liquid temperature and probe identity.'],'sensors','02.07','temperature'),
  ambient:item(['Cảm biến T/RH','Temperature / RH sensor'],['Theo dõi điều kiện khí quanh thiết bị.','Measures ambient temperature and humidity.'],'sensors','02.06','ambient'),
  light:item(['Cảm biến độ rọi','Illuminance sensor'],['Theo dõi lux tại bình. Thông số PAR cần phép đo riêng.','Measures vessel lux. PAR requires a separate instrument.'],'sensors','02.08','light'),
  level:item(['Theo dõi mức dịch','Liquid level'],['Điểm đo mức tham chiếu. Cấu hình phần cứng cần xác minh.','Reference level sensing point. Hardware configuration requires verification.'],'sensors','02.19'),
  lab:item(['Vị trí pH và OD','pH / OD sampling point'],['Mặc định đo định kỳ bằng thiết bị phòng thí nghiệm.','Default is periodic laboratory measurement.'],'sensors','02.09 / 02.20','ph'),
  led:item(['Cụm chiếu LED','LED lighting tower'],['LED 12 V, điều khiển theo chu kỳ sáng.','12 V lighting controlled by photoperiod.'],'led','02.11 / 03.05','led'),
  mcu:item(['Vi điều khiển ESP32','ESP32 controller'],['Thu dữ liệu tại nút và gửi telemetry MQTT.','Collects local readings and emits MQTT telemetry.'],'electronics','02.01 / Ch. 05','mcu'),
  driver:item(['Driver MOSFET','MOSFET driver stage'],['Điều khiển tải 12 V từ tín hiệu 3,3 V với bảo vệ phù hợp.','Switches 12 V loads from 3.3 V logic with protection.'],'electronics','02.11–02.13 / 09.03','driver'),
  buck:item(['Hạ áp DC','DC buck converter'],['Mô-đun cấp 5 V từ đường nguồn 12 V.','Provides a 5 V rail from 12 V.'],'electronics','02.15 / 09.03','buck'),
  adc:item(['ADC tham chiếu','Reference ADC'],['ADS1115 dùng khi chọn nhánh pH analog đã xử lý.','ADS1115 is used when a conditioned analog pH option is selected.'],'electronics','02.09–02.10','adc'),
  power:item(['Nguồn DC','DC power supply'],['Cấp nguồn và dự trữ công suất cho tải đóng ngắt.','Supplies DC and transient headroom for switching loads.'],'electronics','02.15–02.16','power'),
  wiring:item(['Dây nguồn và tín hiệu','Power and signal wiring'],['Sơ đồ tham chiếu cho 12 V, 5 V, 3,3 V, I²C, 1-Wire và ADC.','Illustrative paths for 12 V, 5 V, 3.3 V, I²C, 1-Wire and ADC.'],'wiring','09.03'),
  hub:item(['Measurement Hub','Measurement Hub'],['Trạm đo dùng chung cho các bình, tuần tự chọn nhánh khí.','Shared instrument that samples branches sequentially.'],'hub','01.03 / Ch. 04'),
  housing:item(['Vỏ Hub','Hub housing'],['Vỏ bảo vệ mạch, bẫy giọt và buồng đo.','Housing for electronics, trap and measurement chamber.'],'support','02.27','enclosure'),
  hubCover:item(['Nắp trong suốt của Hub','Transparent Hub cover'],['Che các linh kiện lấy mẫu, có thể tháo để tiếp cận khi bảo trì.','Covers the sampling components and can be removed for service.'],'hub','02.27'),
  valve:item(['Van điện từ thường đóng','Normally closed solenoid'],['Chuyển vật lý đường khí, tách biệt với mux I²C.','Switches physical gas flow. The I²C mux is separate.'],'valves','02.03 / 02.12','valve'),
  chamber:item(['Buồng lấy mẫu','Gas sampling chamber'],['Buồng đo sau xả khí cũ và ổn định tín hiệu.','Measurement chamber after purge and stabilization.'],'sampling','04.05–04.07'),
  co2in:item(['CO₂ đầu vào','Inlet CO₂'],['Cảm biến tham chiếu khí cấp; dữ liệu khí thuộc phiên đo Hub.','Inlet reference sits in a Hub measurement session.'],'sensors','02.04 / 04.03','co2'),
  co2out:item(['CO₂ đầu ra','Outlet CO₂'],['Cảm biến đầu ra trong phiên đo đang xét.','Outlet sensor for the current measurement session.'],'sensors','02.04 / 04.03','co2'),
  o2:item(['O₂ tùy chọn','Optional O₂'],['Kênh nghiên cứu bổ trợ, đưa về NQ nếu dưới ngưỡng.','Exploratory channel, reported as NQ below quantification.'],'sensors','02.05 / 04.08','o2'),
  mux:item(['Mux TCA9548A','TCA9548A mux'],['Tách các thiết bị I²C trùng địa chỉ; không đổi đường khí.','Isolates duplicate I²C addresses without altering gas flow.'],'electronics','02.03 / 09.03','mux'),
  samplePump:item(['Bơm lấy mẫu','Sampling pump'],['Kéo khí qua manifold, bẫy giọt và buồng đo.','Pulls gas through manifold, trap and chamber.'],'pumps','02.14 / 04.06','samplePump'),
  trap:item(['Bẫy ngưng tụ','Condensate trap'],['Giảm nguy cơ khí ẩm và giọt nước vào cảm biến.','Reduces condensation and droplet exposure at gas sensors.'],'sampling','02.27 / 04.05','trap'),
  liquidPort:item(['Cổng lấy mẫu dịch','Liquid sample port'],['Lấy mẫu để đo pH, OD thủ công. Dùng chung để bổ sung dịch, không có van xả đáy.','Draws samples for manual pH and OD and doubles as the refill port. There is no drain valve.'],'containers','23/12/2026 cost plan'),
  controlLink:item(['Dây điều khiển từ Hub','Drive wiring from Hub'],['ESP32 của Hub điều khiển LED và bơm sục của Control qua driver. Control không có vi điều khiển riêng.','The Hub ESP32 drives the Control LED and pump through drivers. The Control has no controller of its own.'],'wiring','23/12/2026 cost plan',undefined,'HUB-01 ESP32 → driver → LED, pump'),
  hubCO2:item(['Cảm biến CO₂ dùng chung','Shared CO₂ sensor'],['Một SCD41 đo tuần tự mọi kênh. Khí vào được nội suy từ hai lượt đo môi trường.','One SCD41 measures every channel in turn. Inlet gas is interpolated from two ambient sessions.'],'sensors','02.04 / 23/12/2026 cost plan','co2'),
  hubTRH:item(['Cảm biến T/RH của khí mẫu','Sample gas T/RH sensor'],['Một SHT31 đo nhiệt độ và độ ẩm trong buồng. Số đọc sau đường ống có thể khác không khí bên ngoài.','One SHT31 measures chamber temperature and humidity. Readings after the tubing can differ from outside air.'],'sensors','02.06 / 23/12/2026 cost plan','ambient'),
  sensorFilter:item(['Lọc bảo vệ cảm biến','Sensor protection filter'],['Giữ bụi và giọt nhỏ trước buồng đo.','Stops dust and fine droplets ahead of the chamber.'],'filters','23/12/2026 cost plan'),
  ambientIntake:item(['Đầu lấy khí môi trường','Ambient air intake'],['Kênh riêng qua van chọn vào Hub, đặt gần đầu cấp khí của các bình. Đây là phần lấy mẫu của giám sát môi trường.','Separate channel through a selector valve, placed near the vessel air intakes. It is the sampling end of environment monitoring.'],'sampling','23/12/2026 cost plan',undefined,'Ambient → valve → chamber'),
  pm:item(['Nhánh lọc hạt khô','Dry particulate branch'],['Đường khí lọc HEPA riêng, đo PM trước và sau.','Separate HEPA airflow with upstream and downstream PM monitoring.'],'filters','02.24 / 04.10'),
  prefilter:item(['Lưới lọc sơ cấp','Prefilter'],['Bảo vệ lõi lọc hạt và quạt.','Protects the filter element and blower.'],'filters','02.24'),
  filter:item(['Lõi HEPA','HEPA element'],['Giữ hạt trong nhánh khí riêng.','Captures particles in the separate dry branch.'],'filters','02.24 / 04.10','filter'),
  fan:item(['Quạt lọc khí','Dry branch blower'],['Tạo lưu lượng qua cụm lọc hạt.','Drives the particulate filtration flow.'],'pumps','02.24','fan'),
  pmSensor:item(['Cảm biến PM','Particulate sensor'],['Theo dõi nồng độ hạt đầu vào và đầu ra.','Reports upstream and downstream particulate concentration.'],'sensors','02.22','pmSensor'),
};
export { nodeParts, hubParts, pmParts };
/** Parts installed on an assembly. The tree, pickers and 3D scene all read this list. */
export function installedParts(s:Simulation,owner:string):string[] {
  const {parts}=hardwareProfiles[s.hardwareProfile];
  if(owner==='PM') return parts.pm;
  if(owner.startsWith('HUB-')) return parts.hub;
  const node=s.nodes.find(n=>n.id===owner);
  return !node?[]:node.blank?parts.control:parts.algae;
}
const compactText:Record<string,Pair>={
  mcu:['Đọc DS18B20, BH1750, điều khiển LED và bơm của bình tảo, gửi telemetry MQTT.','Reads DS18B20 and BH1750, drives culture LED and pump, and emits MQTT telemetry.'],
  lid:['Nắp tháo được với cổng khí và cổng lấy mẫu dịch.','Removable lid with gas and liquid ports.'],
  valve:['Mỗi kênh có một van thường đóng. Chỉ một van mở tại một thời điểm.','One normally closed valve per channel. At most one opens at a time.'],
  chamber:['Buồng đo duy nhất, lần lượt nhận khí môi trường, bình tảo và Control.','The only chamber. It receives ambient, culture and Control gas in turn.'],
  power:['Nguồn DC có bảo vệ của cụm này.','Protected DC supply for this assembly.'],
  wiring:['Dây nguồn và tín hiệu của các linh kiện đang lắp.','Power and signal wiring for installed parts.'],
};
/** The compact Hub ESP32 also drives the Control, which the shared description does not mention. */
export function partDescription(id:string,profile:ProfileId,owner:string):Pair|undefined {
  if(profile==='standard') return parts[id]?.description;
  if(owner.startsWith('HUB-')&&id==='mcu') return ['Điều phối van, bơm mẫu, SCD41, SHT31 và điều khiển LED, bơm sục của Control.','Runs valves, sampling pump, SCD41 and SHT31, and drives the Control LED and aeration pump.'];
  if(owner.startsWith('HUB-')&&id==='driver') return ['Driver cho van chọn kênh và bơm lấy mẫu.','Drivers for selector valves and the sampling pump.'];
  if(owner.startsWith('HUB-')&&id==='power') return ['Nguồn dùng chung cho Hub và Control.','Shared supply for the Hub and Control.'];
  return compactText[id]??parts[id]?.description;
}
export const ambientLabel=AMBIENT_SOURCE;
