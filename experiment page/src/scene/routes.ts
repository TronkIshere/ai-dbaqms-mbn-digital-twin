import type { Pair } from '../domain/config';

export const routeStyles = {
  aeration: {color:'#008477', label:['Đường sục và xả chính','Aeration and primary exhaust']},
  sample: {color:'#aa6200', label:['Nhánh lấy mẫu khí','Gas sampling branch']},
  power: {color:'#4161b8', label:['Dây nguồn và tín hiệu','Power and signal wiring']},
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

export function partRoutes(owner:string,part:string):Route[] {
  if(owner==='PM')return dryParts.has(part)?['dry']:[];
  return (owner.startsWith('HUB-')?hubRoutes:nodeRoutes)[part]??[];
}
