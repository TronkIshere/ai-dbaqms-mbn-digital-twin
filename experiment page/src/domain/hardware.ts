export type Subsystem = 'node' | 'hub' | 'pm';
export type Slot = keyof typeof installed;
type Specification = {
  id: string; slot: string; name: string; maker: string; cost: number; ref: string;
  voltage?: string; watts?: number; maxW?: number; bus?: string; range?: string; size?: string;
  tolerance?: number; resolution?: number; response?: number; maxFlow?: number; URL?: string;
  special?: string;
};
const make = (id: string, slot: string, name: string, maker: string, cost: number, ref: string, extras: Partial<Specification> = {}): Specification =>
  ({ id, slot, name, maker, cost, ref, ...extras });
export const hardware = [
  make('vessel-7','vessel','PBR 5–10 L','Concept PBR',350000,'02.25 / 09.13',{size:'5 L working',maxFlow:2}),
  make('vessel-10','vessel','PBR 10 L','Concept PBR',460000,'02.25 / 09.13',{size:'8 L working',maxFlow:2.8}),
  make('esp32','mcu','ESP32-WROOM DevKit','Espressif',120000,'02.01 / [H1]',{voltage:'5 V / 3.3 V logic',watts:1,bus:'Wi-Fi · MQTT',URL:'https://www.espressif.com/en/products/socs/esp32'}),
  make('esp32s3','mcu','ESP32-S3 DevKit','Espressif',200000,'02.02 / [H1]',{voltage:'5 V / 3.3 V logic',watts:1.2,bus:'Wi-Fi · MQTT',URL:'https://www.espressif.com/en/products/socs/esp32-s3'}),
  make('scd41','co2','SCD41','Sensirion',850000,'02.04 / 04.03 / [H2]',{voltage:'2.4–5.5 V',watts:.06,bus:'I²C 0x62',range:'400–5000 ppm',size:'10.1 × 10.1 × 6.5 mm', response:60,resolution:1,URL:'https://sensirion.com/products/catalog/SCD41'}),
  make('scd40','co2','SCD40','Sensirion',620000,'02.04 / [H2]',{voltage:'2.4–5.5 V',watts:.06,bus:'I²C 0x62',range:'400–2000 ppm',tolerance:85,response:60,resolution:1,URL:'https://sensirion.com/products/catalog/SCD40'}),
  make('mhz19','co2','MH-Z19C','Winsen',430000,'02.04',{voltage:'5 V',watts:.45,bus:'UART / PWM',tolerance:100,response:120,URL:'https://www.winsen-sensor.com/sensors/co2-sensor/mh-z19c.html',special:'Dual-channel UART mapping and low-end response require verification.'}),
  make('no-o2','o2','O₂ reference loan / unavailable','Laboratory',0,'02.05 / 04.08'),
  make('sen0322','o2','SEN0322','DFRobot',1800000,'02.05 / [H3]',{bus:'I²C',range:'0–25 % vol',resolution: .15,URL:'https://wiki.dfrobot.com/sen0322/'}),
  make('sen0465','o2','SEN0465','DFRobot',750000,'02.05 / [H3]',{bus:'I²C',resolution:.15,URL:'https://wiki.dfrobot.com/sen0465'}),
  make('sht31','ambient','SHT31','Sensirion',75000,'02.06 / [H5]',{voltage:'3.3 V logic',bus:'I²C 0x44',URL:'https://sensirion.com/products/catalog/SHT31-DIS-B'}),
  make('ds18b20','temperature','DS18B20','Analog Devices',45000,'02.07 / [H6]',{voltage:'3.0–5.5 V',bus:'1-Wire',URL:'https://www.analog.com/en/products/ds18b20.html'}),
  make('bh1750','light','BH1750','ROHM',40000,'02.08',{voltage:'3.3 V reference board',bus:'I²C 0x23'}),
  make('adc','adc','ADS1115','Texas Instruments',65000,'02.10 / [H7]',{bus:'I²C 0x48',URL:'https://www.ti.com/product/ADS1115'}),
  make('mux','mux','TCA9548A','Texas Instruments',55000,'02.03 / [H4]',{bus:'I²C 0x70',URL:'https://www.ti.com/product/TCA9548A'}),
  make('no-mux','mux','Direct bus / mapping pending','Concept',0,'02.03'),
  make('ph-lab','ph','pH laboratory probe','Laboratory',0,'02.09'),
  make('ph-analog','ph','BNC + conditioned ADC','Reference circuit',160000,'02.09 / 02.10',{voltage:'Verify probe board',bus:'Analog + ADS1115'}),
  make('mosfet','driver','Logic-level MOSFET stage','Reference circuit',70000,'02.11–02.13',{voltage:'3.3 V gate / 12 V load'}),
  make('no-driver','driver','Driver missing','Unconfigured',0,'02.11–02.13'),
  make('buck','buck','12 V → 5 V buck','Reference module',55000,'02.15 / 02.16',{voltage:'12 V → 5 V'}),
  make('valve','valve','Normally closed DC valve','Reference part',200000,'02.12 / 02.28',{voltage:'12 V',watts:3}),
  make('pump','pump','DC aeration pump','Reference part',160000,'02.13',{voltage:'12 V',watts:4,maxFlow:2}),
  make('pump-low','pump','Low-power aeration pump','Illustrative alternative',115000,'02.13',{voltage:'12 V',watts:2,maxFlow:1.1}),
  make('pump-high','pump','Higher-flow aeration pump','Illustrative alternative',260000,'02.13',{voltage:'12 V',watts:9,maxFlow:3}),
  make('sample-pump','samplePump','DC sampling pump','Reference part',260000,'02.14',{voltage:'12 V',watts:4,maxFlow:.5}),
  make('flow','flow','Laboratory rotameter','Reference part',85000,'02.17 / EXP-05',{range:'Check selected SKU'}),
  make('led','led','LED strip 12 V','Reference part',110000,'02.11',{voltage:'12 V',watts:8}),
  make('pms5003','pmSensor','PMS5003','Plantower',315000,'02.22',{voltage:'5 V',bus:'UART'}),
  make('sps30','pmSensor','SPS30','Sensirion',1100000,'02.22 / [H8]',{voltage:'5 V',bus:'UART / I²C',URL:'https://sensirion.com/products/catalog/SPS30'}),
  make('hepa','filter','Dry HEPA module','Reference part',320000,'02.24 / 04.10',{maxFlow:75}),
  make('compact-hepa','filter','Compact dry filter','Illustrative alternative',200000,'02.24',{maxFlow:28}),
  make('psu','power','12 V / 2 A supply','Reference part',160000,'02.15 / 02.16',{voltage:'12 V',maxW:24}),
  make('psu-low','power','12 V / 1 A supply','Illustrative alternative',85000,'02.15 / 02.16',{voltage:'12 V',maxW:12}),
  make('psu-high','power','12 V / 4 A supply','Illustrative alternative',270000,'02.15 / 02.16',{voltage:'12 V',maxW:48}),
  make('enclosure','enclosure','Frame, connectors and enclosure','Reference assembly',160000,'02.16 / 02.27'),
  make('trap','trap','Condensate trap and droplet separator','Reference assembly',270000,'02.27 / 04.05'),
  make('fan','fan','Dry centrifugal blower','Reference part',240000,'02.24',{voltage:'12 V',watts:12,maxFlow:75}),
  make('biology','biology','Medium, strain and batch supplies','Budget allowance',800000,'09.02 / 09.13'),
  make('reserve','reserve','Reference, lab and contingency','Budget allowance',1750000,'09.02'),
];
export const installed = {
  vessel:'vessel-7',mcu:'esp32',co2:'scd41',o2:'no-o2',ambient:'sht31',temperature:'ds18b20',
  light:'bh1750',adc:'adc',mux:'mux',ph:'ph-lab',driver:'mosfet',buck:'buck',valve:'valve',pump:'pump',
  samplePump:'sample-pump',flow:'flow',led:'led',pmSensor:'pms5003',filter:'hepa',power:'psu',
  enclosure:'enclosure',trap:'trap',fan:'fan',biology:'biology',reserve:'reserve',
};
export type Selection = Record<Slot,string>;
export const budget = 11000000;
export const equipment = (id: string) => hardware.find(h => h.id === id);
export const choices = (slot: Slot) => hardware.filter(h => h.slot === slot);
export const selected = (selection: Selection, slot: Slot) => equipment(selection[slot]) ?? equipment(installed[slot])!;
export const supportedChoice = (slot: Slot,id: string) => choices(slot).some(h=>h.id===id);

export function compatibility(parts: Selection, flow: number, sampleFlow: number, pmFlow: number, co2: number, oxygenDelta: number) {
  const co2Part = selected(parts,'co2');
  const pump = selected(parts,'pump');
  const reasons: string[] = [];
  const power = selected(parts,'power').maxW ?? 0;
  const demand = [selected(parts,'mcu').watts,pump.watts,selected(parts,'led').watts].reduce<number>((sum,x)=>sum+(x??0),0);
  if (demand * 1.25 > power) reasons.push('PSU_HEADROOM');
  if (parts.driver === 'no-driver') reasons.push('DRIVER_REQUIRED');
  if (co2Part.bus?.startsWith('I²C') && parts.mux === 'no-mux') reasons.push('I2C_ADDRESS');
  if (parts.co2 === 'mhz19') reasons.push('UART_MAPPING');
  if (co2 < 400 || co2 > (parts.co2 === 'scd40' ? 2000 : 5000)) reasons.push('CO2_RANGE');
  if (flow > (pump.maxFlow ?? 0) || sampleFlow > (selected(parts,'samplePump').maxFlow ?? 0)) reasons.push('FLOW_CAPACITY');
  if (pmFlow > (selected(parts,'filter').maxFlow ?? 0)) reasons.push('FILTER_PRESSURE');
  if (parts.o2 === 'no-o2' || oxygenDelta < (selected(parts,'o2').resolution ?? .15)) reasons.push('O2_UNRESOLVED');
  if (parts.ph === 'ph-analog') reasons.push('ANALOG_VERIFY');
  return reasons;
}

export function bom(parts: Selection, nodes: number, hubs: number, pmEnabled: boolean) {
  const counts: (readonly [Slot,number,string])[] = [
    ...(['vessel','ambient','temperature','light','pump','led','enclosure','ph'] as const).map(s=>[s,nodes,'Bio-Node'] as const),
    ['mcu',nodes+hubs,'Bio-Node + Hub'],['flow',nodes+hubs,'Bio-Node + Hub'],
    ['driver',nodes+hubs,'Bio-Node + Hub'],['buck',nodes+hubs,'Bio-Node + Hub'],
    ['power',nodes+hubs+(pmEnabled?1:0),'Power'],['co2',hubs*2,'Hub'],['o2',hubs,'Hub'],
    ['valve',nodes,'Hub'],['mux',hubs,'Hub'],['trap',hubs,'Hub'],['samplePump',hubs,'Hub'],
    ['adc',parts.ph==='ph-analog'?nodes:0,'Bio-Node'],['pmSensor',pmEnabled?2:0,'PM'],
    ['filter',pmEnabled?1:0,'PM'],['fan',pmEnabled?1:0,'PM'],['biology',Math.ceil(Math.max(0,nodes-1)/2),'Lab'],['reserve',1,'Lab'],
  ];
  const rows = counts.filter(([,quantity])=>quantity>0).map(([slot,quantity,group])=>{
    const item=selected(parts,slot);
    return { item, quantity, group, subtotal:item.cost*quantity, optional:group==='PM'||slot==='o2' };
  });
  const total=rows.reduce((sum,row)=>sum+row.subtotal,0);
  const groupTotals=Object.fromEntries([...new Set(rows.map(r=>r.group))].map(group=>[group,rows.filter(r=>r.group===group).reduce((sum,r)=>sum+r.subtotal,0)]));
  return { rows,total,groupTotals,remaining:budget-total,
    perNode:nodes===0?0:(groupTotals['Bio-Node']??0)/nodes,
    shared:groupTotals.Hub??0,dedicated:total+Math.max(0,nodes-hubs)*2*selected(parts,'co2').cost };
}
