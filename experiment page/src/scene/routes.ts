import type { Pair } from '../domain/config';
import type { ProfileId } from '../domain/profiles';

export const routeStyles = {
  aeration: {color:'#008477', label:['Đường sục và xả chính','Aeration and primary exhaust']},
  sample: {color:'#aa6200', label:['Nhánh lấy mẫu khí','Gas sampling branch']},
  power: {color:'#4161b8', label:['Dây nguồn và tín hiệu','Power and signal wiring']},
  supply: {color:'#008477', label:['Đường cấp khí sục','Aeration supply']},
  vent: {color:'#4b8f3c', label:['Đường xả chính, luôn thông','Primary exhaust, always open']},
  ambient: {color:'#8a4fb0', label:['Đường lấy khí môi trường','Ambient sampling line']},
  post: {color:'#8a5a44', label:['Khí thoát sau buồng đo','Post-chamber exhaust']},
  drive: {color:'#c0392b', label:['Hub điều khiển LED và bơm Control','Hub drive to Control LED and pump']},
  dry: {color:'#008477', label:['Đường khí qua lọc khô','Dry filtration airflow']},
} satisfies Record<string,{color:string;label:Pair}>;

type Route = keyof typeof routeStyles;
const nodeRoutes: Partial<Record<string,Route[]>> = {
  vessel:['aeration','sample'], lid:['aeration','sample'], headspace:['aeration','sample'], liquid:['aeration'],
  intake:['aeration'], pump:['aeration','power'], flow:['aeration'], check:['aeration'],
  diffuser:['aeration'], exhaust:['aeration'], sampleLine:['sample'],
  mcu:['power'], buck:['power'], driver:['power'], adc:['power'], power:['power'], wiring:['power'], led:['power'],
};
const hubRoutes: Partial<Record<string,Route[]>> = {
  valve:['sample','power'], trap:['sample'], chamber:['sample'], co2in:['sample'], co2out:['sample'],
  o2:['sample'], flow:['sample'], samplePump:['sample','power'], exhaust:['sample'],
  mcu:['power'], mux:['power'], driver:['power'], power:['power'], wiring:['power'],
};
const dryParts = new Set(['prefilter','filter','fan','pmSensor','exhaust']);

/** Profiles with an ambient channel name each gas path separately instead of grouping aeration and exhaust. */
const compactNode: Partial<Record<string,Route[]>> = {
  ...nodeRoutes,vessel:['supply','vent','sample'],lid:['supply','vent','sample'],headspace:['vent','sample'],liquid:['supply'],
  intake:['supply'],pump:['supply','power'],check:['supply'],diffuser:['supply'],exhaust:['vent'],
};
const controlNode: Partial<Record<string,Route[]>> = {
  ...compactNode,pump:['supply','drive'],led:['drive'],driver:['drive'],wiring:['drive'],controlLink:['drive'],
};
const compactHub: Partial<Record<string,Route[]>> = {
  ...hubRoutes,ambientIntake:['ambient'],valve:['ambient','sample','power'],trap:['ambient','sample'],sensorFilter:['ambient','sample'],
  chamber:['ambient','sample','post'],hubCO2:['ambient','sample'],hubTRH:['ambient','sample'],samplePump:['sample','post','power'],
  exhaust:['post'],mcu:['power','drive'],buck:['power'],
};
export function partRoutes(owner:string,part:string,profile:ProfileId='standard',blank=false):Route[] {
  if(profile!=='standard')return (owner.startsWith('HUB-')?compactHub:blank?controlNode:compactNode)[part]??[];
  if(owner==='PM')return dryParts.has(part)?['dry']:[];
  return (owner.startsWith('HUB-')?hubRoutes:nodeRoutes)[part]??[];
}
