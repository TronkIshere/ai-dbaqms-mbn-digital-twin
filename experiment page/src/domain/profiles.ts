import type { Pair } from './config';
import { installed, type Selection } from './hardware';

export const profileIds=['standard','costOptimized'] as const;
export type ProfileId=typeof profileIds[number];
export type Role='algae'|'control';
/** ONLINE: node sensor. HUB: published Hub session. MANUAL: recorded by a person. The rest explain why no value exists. */
export type Support='ONLINE'|'HUB'|'MANUAL'|'NOT_INSTALLED'|'NOT_SUPPORTED'|'NOT_APPLICABLE';
export const capabilityLabels={
  controller:['Vi điều khiển riêng của nút','Node controller'],
  water_temperature:['Nhiệt độ dịch','Water temperature'],
  light_intensity:['Độ rọi (lux)','Illuminance (lux)'],
  online_ph:['pH trực tuyến','Online pH'],
  manual_ph:['pH đo thủ công','Manual pH'],
  outlet_co2:['CO₂ đầu ra','Outlet CO₂'],
  ambient_co2:['CO₂ môi trường','Ambient CO₂'],
  gas_temperature:['Nhiệt độ khí tại buồng đo','Chamber gas temperature'],
  gas_humidity:['Độ ẩm khí tại buồng đo','Chamber gas humidity'],
  gas_flow_sensor:['Lưu lượng khí điện tử','Electronic gas flow'],
  manual_flow:['Lưu lượng khí đo thủ công','Manual gas flow'],
  water_level_sensor:['Mực nước','Liquid level'],
  power_sensor:['Công suất điện','Electrical power'],
  oxygen:['O₂ khí ra','Outlet O₂'],
  particulate:['Bụi mịn PM','Particulates'],
  manual_od:['OD đo thủ công','Manual OD'],
  culture_model:['Trạng thái mẻ từ mô hình','Modelled culture state'],
} satisfies Record<string,Pair>;
export type Capability=keyof typeof capabilityLabels;
export type Capabilities=Record<Capability,Support>;

export const nodeParts=['vessel','lid','liquid','headspace','intake','pump','flow','check','diffuser','exhaust','sampleLine','led','ambient','temperature','level','light','lab','mcu','buck','driver','adc','power','wiring','frame'];
export const hubParts=['housing','hubCover','valve','trap','chamber','co2in','co2out','o2','flow','samplePump','mcu','mux','driver','power','wiring','exhaust'];
export const pmParts=['prefilter','pmSensor','filter','fan','exhaust'];
const without=(list:string[],...removed:string[])=>list.filter(id=>!removed.includes(id));
const compactNode=[...without(nodeParts,'flow','ambient','level','lab','adc'),'liquidPort'];

type Profile={
  label:Pair; summary:Pair;
  /** Standard keeps the scenario topology. A fixed layout ignores scenario node and Hub counts. */
  layout:{algae:readonly [min:number,max:number];hubs:number}|null;
  maxNodes:number; maxHubs:number;
  capabilities:Record<Role,Capabilities>;
  parts:{algae:string[];control:string[];hub:string[];pm:string[]};
  selection:Selection|null;
  sampling:{ambientChannel:boolean};
  controlDriver:'node'|'hub';
  /** Simulation parameters. They need bench validation or an approved SOP before real use. */
  monitoring:{manualHours:number;ambientDriftPpm:number;referenceGapSeconds:number;sessionSeconds:number};
  limitations:Pair[];
};
const standardNode:Capabilities={
  controller:'ONLINE',water_temperature:'ONLINE',light_intensity:'ONLINE',online_ph:'ONLINE',manual_ph:'NOT_SUPPORTED',
  outlet_co2:'HUB',ambient_co2:'HUB',gas_temperature:'NOT_SUPPORTED',gas_humidity:'NOT_SUPPORTED',
  gas_flow_sensor:'ONLINE',manual_flow:'NOT_SUPPORTED',water_level_sensor:'ONLINE',power_sensor:'ONLINE',
  oxygen:'HUB',particulate:'ONLINE',manual_od:'NOT_SUPPORTED',culture_model:'ONLINE',
};
const compactAlgae:Capabilities={
  controller:'ONLINE',water_temperature:'ONLINE',light_intensity:'ONLINE',online_ph:'NOT_INSTALLED',manual_ph:'MANUAL',
  outlet_co2:'HUB',ambient_co2:'HUB',gas_temperature:'HUB',gas_humidity:'HUB',
  gas_flow_sensor:'NOT_INSTALLED',manual_flow:'MANUAL',water_level_sensor:'NOT_INSTALLED',power_sensor:'NOT_INSTALLED',
  oxygen:'NOT_INSTALLED',particulate:'NOT_INSTALLED',manual_od:'MANUAL',culture_model:'NOT_SUPPORTED',
};
export const hardwareProfiles:Record<ProfileId,Profile>={
  standard:{
    label:['Tiêu chuẩn','Standard'],
    summary:['Cấu hình nghiên cứu gốc, đo CO₂ vào và ra bằng hai cảm biến.','Original research configuration with paired inlet and outlet CO₂ sensors.'],
    layout:null,maxNodes:100,maxHubs:20,
    capabilities:{algae:standardNode,control:{...standardNode,culture_model:'NOT_APPLICABLE'}},
    parts:{algae:nodeParts,control:nodeParts,hub:hubParts,pm:pmParts},
    selection:null,sampling:{ambientChannel:false},controlDriver:'node',
    monitoring:{manualHours:24,ambientDriftPpm:0,referenceGapSeconds:0,sessionSeconds:270},
    limitations:[],
  },
  costOptimized:{
    label:['Tối ưu chi phí','Cost-Optimized'],
    summary:['Một cảm biến CO₂ tại Hub đo lần lượt môi trường, bình tảo và đối chứng.','One Hub CO₂ sensor samples ambient air, culture and control in turn.'],
    layout:{algae:[1,2],hubs:1},maxNodes:3,maxHubs:1,
    capabilities:{algae:compactAlgae,control:{...compactAlgae,controller:'NOT_APPLICABLE',water_temperature:'NOT_INSTALLED',light_intensity:'NOT_INSTALLED',manual_od:'NOT_APPLICABLE',culture_model:'NOT_APPLICABLE'}},
    parts:{
      algae:compactNode,
      control:[...without(compactNode,'mcu','buck','power','temperature','light'),'controlLink'],
      hub:['housing','hubCover','ambientIntake','valve','trap','sensorFilter','chamber','hubCO2','hubTRH','samplePump','mcu','driver','buck','power','wiring','exhaust'],
      pm:[],
    },
    selection:{...installed,mux:'no-mux',o2:'no-o2'},
    sampling:{ambientChannel:true},controlDriver:'hub',
    monitoring:{manualHours:24,ambientDriftPpm:40,referenceGapSeconds:900,sessionSeconds:540},
    limitations:[
      ['CO₂ đầu vào được nội suy từ hai lượt đo môi trường, không đo đồng thời với khí ra.','Inlet CO₂ is interpolated from two ambient sessions, not measured together with outlet gas.'],
      ['Không có pH trực tuyến. Thiếu pH không phải lỗi thiết bị và không cho biết pH bình thường.','No online pH. Its absence is neither a device fault nor evidence that pH is normal.'],
      ['Không quy đổi ppm sang khối lượng CO₂ khi chưa có lưu lượng đo thủ công còn hiệu lực.','CO₂ mass is not derived from ppm without a current manual flow reading.'],
      ['Độ tương đương nhiệt độ, ánh sáng và sục khí của Control cần kiểm bằng thực nghiệm.','Control temperature, light and aeration equivalence needs experimental verification.'],
      ['Một bình tảo chỉ dùng để thử vận hành, không tạo lặp sinh học.','A single culture vessel is for commissioning and provides no biological replication.'],
    ],
  },
};
export const capabilitiesFor=(id:ProfileId,blank:boolean)=>hardwareProfiles[id].capabilities[blank?'control':'algae'];
export const isReported=(support:Support)=>support==='ONLINE'||support==='HUB';

type CostRow={part?:string;name:Pair;unit:number;algae?:number;control?:number;hub?:number|((channels:number)=>number);supply?:number};
const both={algae:1,control:1};
/** Prices from "Tối ưu chi phí dự kiến của dự án", 23 Dec 2026. Estimates in VND, not supplier quotes. */
const costRows:CostRow[]=[
  {part:'mcu',name:['ESP32 WROOM DevKit','ESP32 WROOM DevKit'],unit:100000,algae:1,hub:1},
  {part:'temperature',name:['DS18B20 chống nước','Waterproof DS18B20'],unit:45000,algae:1},
  {part:'light',name:['BH1750','BH1750'],unit:35000,algae:1},
  {part:'led',name:['Thanh LED liền đế nhôm','LED bar with aluminium base'],unit:90000,...both},
  {part:'pump',name:['Bơm sục khí DC 12 V','12 V aeration pump'],unit:150000,...both},
  {part:'driver',name:['MOSFET driver','MOSFET driver'],unit:20000,algae:2,control:2,hub:channels=>channels+1},
  {part:'power',name:['Adapter 12 V','12 V adapter'],unit:100000,algae:1},
  {part:'buck',name:['Buck LM2596','LM2596 buck'],unit:25000,algae:1,hub:1},
  {part:'wiring',name:['Cầu chì, diode, terminal của nút','Node fuse, diode and terminals'],unit:35000,...both},
  {part:'wiring',name:['PCB, dây và giắc nối của nút','Node PCB, wire and connectors'],unit:50000,...both},
  {part:'vessel',name:['Bình trong suốt và nắp','Transparent vessel and lid'],unit:100000,...both},
  {part:'intake',name:['Ống silicone','Silicone tubing'],unit:25000,...both},
  {part:'diffuser',name:['Đầu sủi khí','Diffuser'],unit:20000,...both},
  {part:'check',name:['Van một chiều','Check valve'],unit:15000,...both},
  {part:'intake',name:['Lọc khí đầu vào','Inlet air filter'],unit:25000,...both},
  {part:'sampleLine',name:['Đầu nối chữ T','T fitting'],unit:5000,algae:2,control:2},
  {part:'lid',name:['Đầu nối xuyên thành','Bulkhead fitting'],unit:10000,algae:4,control:4},
  {part:'lid',name:['Gioăng, O-ring','Gaskets and O-rings'],unit:15000,...both},
  {part:'liquidPort',name:['Cổng lấy mẫu dịch','Liquid sample port'],unit:25000,...both},
  {part:'sampleLine',name:['Cổng lấy mẫu khí','Gas sample port'],unit:15000,...both},
  {part:'exhaust',name:['Cổng thoát khí chính','Primary exhaust port'],unit:15000,...both},
  {part:'sampleLine',name:['Khớp nối tháo nhanh','Quick connector'],unit:15000,...both},
  {part:'frame',name:['Hộp mạch của nút','Node circuit box'],unit:50000,algae:1},
  {part:'frame',name:['Phần khung dùng chung','Share of common stand'],unit:40000,...both},
  {part:'hubCO2',name:['SCD41','SCD41'],unit:550000,hub:1},
  {part:'hubTRH',name:['SHT31','SHT31'],unit:80000,hub:1},
  {part:'valve',name:['Van điện từ khí NC 12 V','12 V NC gas solenoid'],unit:150000,hub:channels=>channels},
  {part:'samplePump',name:['Bơm lấy mẫu khí DC','DC sampling pump'],unit:250000,hub:1},
  {part:'chamber',name:['Buồng đo khí dùng chung','Shared gas chamber'],unit:80000,hub:1},
  {part:'trap',name:['Bẫy nước ngưng tụ','Condensate trap'],unit:50000,hub:1},
  {part:'sensorFilter',name:['Lọc bảo vệ cảm biến','Sensor protection filter'],unit:25000,hub:1},
  {part:'ambientIntake',name:['Ống dẫn khí của Hub','Hub gas tubing'],unit:60000,hub:1},
  {part:'valve',name:['Đầu nối và khớp nhanh của Hub','Hub fittings and quick connectors'],unit:80000,hub:1},
  {part:'power',name:['Nguồn dùng chung Hub và Control','Shared Hub and Control supply'],unit:180000,hub:1},
  {part:'wiring',name:['Cầu chì, diode, terminal của Hub','Hub fuse, diode and terminals'],unit:40000,hub:1},
  {part:'wiring',name:['PCB, dây và giắc nối của Hub','Hub PCB, wire and connectors'],unit:60000,hub:1},
  {part:'housing',name:['Hộp bảo vệ Hub','Hub enclosure'],unit:100000,hub:1},
  {name:['Giống Chlorella vulgaris','Chlorella vulgaris strain'],unit:250000,supply:1},
  {name:['Môi trường dinh dưỡng','Culture medium'],unit:250000,supply:1},
  {name:['Nước chuẩn bị môi trường','Medium preparation water'],unit:100000,supply:1},
  {name:['Dung dịch hiệu chuẩn pH','pH calibration solution'],unit:100000,supply:1},
  {name:['Vật tư lấy mẫu','Sampling supplies'],unit:100000,supply:1},
  {name:['Vật tư vệ sinh, khử nhiễm','Cleaning supplies'],unit:70000,supply:1},
];
/** Estimate for two culture vessels and one control before optimisation. */
export const referenceCost=10408000;
export function profileCost(algae:number) {
  const channels=algae+2;
  const groups=[
    ['Bio-Node',algae,(r:CostRow)=>r.algae],['Control Node',1,(r:CostRow)=>r.control],
    ['Hub',1,(r:CostRow)=>typeof r.hub==='function'?r.hub(channels):r.hub],['Lab',1,(r:CostRow)=>r.supply],
  ] as const;
  const rows=groups.flatMap(([group,times,read])=>costRows.flatMap(row=>{
    const quantity=(read(row)??0)*times;
    return quantity?[{group,part:row.part,name:row.name,cost:row.unit,quantity,subtotal:quantity*row.unit}]:[];
  }));
  const groupTotals=Object.fromEntries(groups.map(([group])=>[group,rows.filter(r=>r.group===group).reduce((sum,r)=>sum+r.subtotal,0)]));
  return {rows,groupTotals,total:rows.reduce((sum,r)=>sum+r.subtotal,0)};
}
