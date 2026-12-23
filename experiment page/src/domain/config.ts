import { z } from 'zod';

export type Lang = 'vi' | 'en';
export type Pair = readonly [vi: string, en: string];
export const localized = (lang: Lang, pair: Pair) => pair[lang === 'vi' ? 0 : 1];
type Section = 'air' | 'gas' | 'culture' | 'pm';
type Param = { label: Pair; section: Section; unit: string; value: number; min: number; max: number; step: number; advanced?: boolean; range?: readonly [number, number]; description?: Pair };
const p = (label: Pair, section: Section, unit: string, value: number, min: number, max: number, step: number, extra: Partial<Param> = {}): Param =>
  ({ label, section, unit, value, min, max, step, ...extra });
const advanced = {advanced: true};

export const PARAMETERS = {
  co2: p(['CO₂ không khí','Ambient CO₂'],'air','ppm',480,300,5000,10,{range:[400,1000],description:['Nồng độ nền tại đầu vào. Giá trị dưới 400 ppm nằm ngoài dải định lượng công bố của SCD41.','Inlet background. Values below 400 ppm are outside the specified SCD41 measurement range.']}),
  oxygen: p(['O₂ không khí','Ambient O₂'],'air','% v/v',20.95,18,23,.01,advanced),
  pm1: p(['Bụi PM1.0','PM1.0'],'air','µg/m³',7,0,300,1,advanced),
  pm25: p(['Bụi PM2.5','PM2.5'],'air','µg/m³',18,0,400,1),
  pm10: p(['Bụi PM10','PM10'],'air','µg/m³',28,0,600,1,advanced),
  temp: p(['Nhiệt độ khí','Air temperature'],'air','°C',25,5,45,.1),
  humidity: p(['Độ ẩm tương đối','Relative humidity'],'air','%',57,10,100,1),
  pressure: p(['Áp suất khí','Air pressure'],'air','kPa',101.325,85,112,.001,advanced),
  roomVolume: p(['Thể tích phòng','Room volume'],'air','m³',45,10,1000,1,advanced),
  ventilation: p(['Thông gió','Ventilation'],'air','h⁻¹',.8,0,12,.1,advanced),
  occupants: p(['Nguồn CO₂ từ người','Occupancy CO₂'],'air','L/h',0,0,200,1,advanced),
  outsideCO2: p(['CO₂ ngoài trời','Outdoor CO₂'],'air','ppm',420,300,1000,1,advanced),
  outsidePM: p(['PM2.5 ngoài trời','Outdoor PM2.5'],'air','µg/m³',10,0,300,1,advanced),
  particles: p(['Nguồn hạt trong phòng','Indoor particle source'],'air','µg/h',0,0,20000,10,advanced),
  flow: p(['Sục khí từng bình','Aeration per vessel'],'gas','L/min',1,0,3,.05,{range:[.5,1.6]}),
  pumpPower: p(['Công suất bơm','Pump power'],'gas','%',100,0,100,1,advanced),
  sampleFlow: p(['Lưu lượng lấy mẫu','Sampling flow'],'gas','L/min',.2,0,1,.01),
  resistance: p(['Cản đường khí','Gas flow resistance'],'gas','',.12,0,2,.01,advanced),
  tubeResistance: p(['Cản ống lấy mẫu','Sampling tube resistance'],'gas','',.08,0,2,.01,advanced),
  purge: p(['Thời gian xả khí cũ','Purge duration'],'gas','s',90,5,240,5),
  stabilize: p(['Thời gian ổn định','Stabilization'],'gas','s',60,5,240,5),
  sample: p(['Thời gian đo','Sampling duration'],'gas','s',25,5,120,5,advanced),
  valveInterval: p(['Khoảng chuyển van','Valve interval'],'gas','s',5,5,60,5,advanced),
  imbalance: p(['Mất cân bằng lưu lượng','Flow imbalance'],'gas','%',8,0,70,1,advanced),
  noise: p(['Nhiễu chênh CO₂ giả lập','Simulated CO₂ difference noise'],'gas','ppm',12,0,85,1,advanced),
  threshold: p(['Ngưỡng định lượng minh họa','Illustrative quantification threshold'],'gas','ppm',35,5,200,1),
  liquidVolume: p(['Thể tích làm việc','Working volume'],'culture','L',5,1,8,.1),
  level: p(['Mức dịch ban đầu','Initial liquid level'],'culture','%',96,30,100,1,advanced),
  waterTemp: p(['Nhiệt độ dịch','Water temperature'],'culture','°C',25.5,10,45,.1,{range:[21,31]}),
  ph: p(['pH mục tiêu','Target pH'],'culture','pH',7.1,4,10,.1,{range:[6,8.5]}),
  do: p(['Oxy hòa tan giả lập','Simulated dissolved oxygen'],'culture','mg/L',7,0,16,.1,advanced),
  initialBiomass: p(['Mật độ tảo khi tạo mẻ','Batch start biomass'],'culture','g/L',.23,.01,2,.01),
  nutrients: p(['Dinh dưỡng khi tạo mẻ','Batch start nutrients'],'culture','%',78,0,100,1),
  evaporation: p(['Tốc độ bay hơi cơ sở','Base evaporation rate'],'culture','mL/day',25,0,600,5,advanced),
  odFactor: p(['Hệ số quy đổi OD minh họa','Illustrative OD factor'],'culture','OD / (g/L)',.9,.1,2,.05,advanced),
  mixing: p(['Trộn do sục khí','Aeration mixing factor'],'culture','%',85,0,100,1,advanced),
  recirculation: p(['Tuần hoàn chất lỏng tùy chọn','Optional liquid recirculation'],'culture','L/min',0,0,3,.05,advanced),
  initialAge: p(['Tuổi khi tạo mẻ','Batch start age'],'culture','d',2,0,40,.5,advanced),
  light: p(['Độ rọi tại bình','Vessel illuminance'],'culture','lx',2800,0,15000,100,{range:[1000,6500]}),
  ledPower: p(['Công suất LED','LED power'],'culture','%',82,0,100,1,advanced),
  photoperiod: p(['Chu kỳ sáng','Photoperiod'],'culture','h/day',16,0,24,1),
  stress: p(['Mức stress minh họa','Illustrative stress'],'culture','%',0,0,100,1,advanced),
  maintenanceDays: p(['Chu kỳ kiểm tra bảo trì','Maintenance inspection interval'],'culture','d',14,1,40,1,advanced),
  fan: p(['Công suất quạt PM','PM fan output'],'pm','%',80,0,100,1),
  dryFlow: p(['Lưu lượng nhánh khô','Dry branch airflow'],'pm','m³/h',30,0,180,1),
  efficiency: p(['Tỷ lệ giữ hạt thiết kế','Nominal particle capture'],'pm','%',90,0,100,1),
  load: p(['Tải lọc khi lắp','New scenario filter loading'],'pm','%',12,0,100,1),
  drop: p(['Chênh áp lọc sạch','Clean filter pressure drop'],'pm','Pa',45,0,250,1,advanced),
  filterAge: p(['Tuổi lọc khi lắp','Initial filter age'],'pm','d',2,0,60,1,advanced),
  bypass: p(['Rò qua mép lọc','Filter bypass leakage'],'pm','%',5,0,100,1,advanced),
  pmInBias: p(['Độ lệch đo PM đầu vào','PM inlet reading bias'],'pm','µg/m³',0,-100,100,1,advanced),
  pmOutBias: p(['Độ lệch đo PM đầu ra','PM outlet reading bias'],'pm','µg/m³',0,-100,100,1,advanced),
} as const;

export type Parameter = keyof typeof PARAMETERS;
export type Settings = Record<Parameter, number>;
export const keys = Object.keys(PARAMETERS) as Parameter[];
export const defaults = Object.fromEntries(keys.map(key => [key, PARAMETERS[key].value])) as Settings;
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export function limit(key: Parameter, value: number) {
  const { value: initial, min, max } = PARAMETERS[key];
  return Number.isFinite(value) ? clamp(value, min, max) : initial;
}

export const faults = ['pump','led','valve','hub','drift','oxygen','carry','blocked','shared','ai','invalid','leak','stuck','offline','sensor','swing'] as const;
export type Fault = typeof faults[number];
export const SCENARIO_SCHEMA = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,48}$/),
  label: z.tuple([z.string().min(1).max(120), z.string().min(1).max(120)]),
  description: z.tuple([z.string().max(260), z.string().max(260)]),
  settings: z.partialRecord(z.enum(keys),z.number()).default({}),
  faults: z.array(z.enum(faults)).max(faults.length).default([]),
  count: z.number().int().min(1).max(100).default(3),
  hubs: z.number().int().min(1).max(20).default(1),
  pmEnabled: z.boolean().default(false),
  room: z.boolean().default(false),
  startHour: z.number().min(0).max(23).default(8),
  seed: z.number().int().min(1).max(2147483647).default(41),
});
export type Scenario = z.infer<typeof SCENARIO_SCHEMA>;
type InputScenario = Partial<Pick<Scenario,'count'|'hubs'|'pmEnabled'|'room'|'startHour'|'seed'>>;
const make = (id: string, label: Pair, description: Pair, settings: Partial<Settings> = {}, faults: Fault[] = [], options: InputScenario = {}): Scenario =>
  SCENARIO_SCHEMA.parse({ id, label, description, settings, faults, ...options });
export const scenarios = [
  make('normal',['Vận hành chuẩn','Normal operation'],['Hai bình tảo và một bình đối chứng. Theo dõi chu kỳ lấy mẫu Hub.','Two culture vessels and one blank. Observe the Hub sampling cycle.']),
  make('high-co2',['CO₂ nền cao','High ambient CO₂'],['CO₂ đầu vào tăng. Kiểm tra chênh lệch và dải đo.','Inlet CO₂ rises. Check differential and sensor range.'],{co2:1450}),
  make('high-pm',['PM2.5 cao','High PM2.5'],['Bật nhánh lọc khô để quan sát PM trước và sau lọc.','Enable the dry branch and inspect PM upstream and downstream.'],{pm25:125,pm10:175},[],{pmEnabled:true}),
  make('low-flow',['Lưu lượng thấp','Low airflow'],['Kiểm tra bơm và sức cản đường sục.','Inspect aeration pump and intake resistance.'],{flow:.24}),
  make('high-flow',['Lưu lượng cao','Excessive airflow'],['Đối chiếu lưu lượng từng bình.','Inspect the node airflow imbalance.'],{flow:2.8}),
  make('hot',['Dịch nuôi nóng','High water temperature'],['Kiểm tra cờ stress nhiệt và tác động tới sinh trưởng.','Check thermal stress and growth impacts.'],{waterTemp:38}),
  make('cold',['Dịch nuôi lạnh','Low water temperature'],['Theo dõi đáp ứng nhiệt độ thấp.','Observe low-temperature response.'],{waterTemp:15}),
  make('ph',['pH bất ổn','pH instability'],['Xác nhận pH từ phép đối chiếu rồi xem tình trạng mẻ.','Confirm pH and inspect batch status.'],{ph:5.1,stress:32}),
  make('nutrients',['Thiếu dinh dưỡng','Nutrient limitation'],['So sánh sinh trưởng với mẻ chuẩn.','Compare growth with the reference run.'],{nutrients:10}),
  make('decline',['Pha suy giảm','Biomass decline'],['Kiểm tra sinh khối thay đổi theo thời gian và thay mẻ nếu cần.','Inspect biomass trend and review culture replacement.'],{initialAge:27,initialBiomass:.85,stress:74}),
  make('dense',['Mật độ tảo cao','High biomass density'],['Thử thu hoạch từng phần trong mô phỏng.','Try partial biomass harvesting.'],{initialBiomass:1.55}),
  make('dim',['Thiếu sáng','Insufficient light'],['Kiểm tra công suất LED và giờ sáng.','Inspect LED output and photoperiod.'],{light:400}),
  make('bright',['Thừa sáng','Excessive light'],['Giảm độ rọi hoặc thay chu kỳ sáng.','Reduce illuminance or change photoperiod.'],{light:10500}),
  make('evaporation',['Bay hơi nhanh','Fast evaporation'],['Theo dõi thể tích và bổ sung nước.','Inspect volume and replenish water.'],{evaporation:420,humidity:25,level:78}),
  make('pump',['Hỏng bơm','Pump failure'],['Dòng sục ở BN-001 dừng. Thử thao tác sửa bơm.','BN-001 aeration stops. Try pump repair.'],{},['pump']),
  make('led',['Hỏng LED','LED failure'],['Kiểm tra dây và nguồn LED tại BN-001.','Inspect BN-001 LED wiring and power.'],{},['led']),
  make('valve',['Kẹt van','Stuck sampling valve'],['Hub hủy lượt đo của BN-001. Đường xả bình vẫn thông.','Hub aborts BN-001 sampling. Vessel exhaust stays open.'],{},['valve']),
  make('hub',['Hub mất kết nối','Hub offline'],['Theo dõi nguồn và phiên đo của Hub.','Inspect Hub power and measurement sessions.'],{},['hub']),
  make('drift',['Trôi cảm biến CO₂','CO₂ sensor drift'],['Quan sát sai lệch và thực hiện hiệu chuẩn mô phỏng.','Observe bias and perform simulated calibration.'],{},['drift']),
  make('oxygen',['O₂ dưới khả năng đo','Unresolvable O₂'],['Theo dõi trạng thái O₂ dưới ngưỡng định lượng.','Observe O₂ below quantification.'],{},['oxygen']),
  make('carry',['Khí lưu lại sau chuyển van','Gas carryover'],['Kiểm tra xả khí cũ và kéo dài thời gian purge.','Inspect residual gas and increase purge timing.'],{purge:10},['carry']),
  make('blocked',['Lọc HEPA bít','HEPA blockage'],['Xem chênh áp, sau đó thử thay lõi lọc.','Inspect pressure drop and try replacing the filter.'],{load:94},['blocked'],{pmEnabled:true}),
  make('shared',['Lỗi hạ tầng chung','Shared infrastructure failure'],['Nhiều nút mất telemetry từ cùng hạ tầng.','Multiple nodes lose telemetry from shared infrastructure.'],{},['shared'],{count:5,hubs:2}),
  make('maintenance',['Bảo trì mẻ nuôi','Culture maintenance'],['Bình cạn và mẻ già. Thử bổ sung nước, vệ sinh hoặc tạo mẻ mới.','Aged batch and low volume. Try replenishing, cleaning or creating a batch.'],{level:71,initialAge:32}),
  make('night',['Chuyển sáng sang tối','Day/night transition'],['Đo khí vào cuối pha sáng để quan sát đổi dấu hô hấp.','Sample near lights-off and inspect signed respiration.'],{},[],{startHour:21}),
  make('ai',['Dịch vụ AI gián đoạn','AI service unavailable'],['Quy tắc cục bộ vẫn chạy khi dịch vụ giả lập vắng mặt.','Local rules continue while the mock AI is unavailable.'],{},['ai']),
  make('invalid',['Lệnh AI không hợp lệ','Invalid AI command'],['Thử lệnh tắt tất cả sục khí và quan sát từ chối.','Try turning off all aeration and inspect the rejection.'],{},['invalid']),
  make('sensor',['Cảm biến CO₂ của Hub mất tín hiệu','Hub CO₂ sensor offline'],['Phiên đo hết thời gian chờ và không tạo số liệu thay thế.','Sessions time out and no substitute values are created.'],{},['sensor']),
  make('swing',['CO₂ môi trường dao động nhanh','Fast ambient CO₂ swings'],['Khí nền đổi trong lúc Hub đo. Xem khi nào chênh lệch CO₂ bị đánh dấu không đáng tin.','Background gas changes while the Hub samples. See when the CO₂ difference is marked unreliable.'],{},['swing']),
  make('large',['Mạng 100 nút','100-node network'],['Dùng lưới cụm và chọn từng nút để xem chi tiết.','Use the cluster grid and select a node for detail.'],{},[],{count:100,hubs:10}),
];
