import { expect, test, type Page } from '@playwright/test';

const shot=(page:Page,name:string)=>page.screenshot({path:'test-results/captures/'+name+'.png',animations:'disabled',timeout:30000});
const pause=(page:Page)=>page.getByRole('button',{name:'Tạm dừng',exact:true}).first().click();
const choose=(page:Page,name:string)=>page.getByRole('group',{name:'Cấu hình phần cứng'}).getByRole('button',{name,exact:true}).click();
function watch(page:Page) {
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))errors.push(r.url());});
  return errors;
}
test('switches hardware profiles in place, keeps them in sync and restores the choice',async({page})=>{
  const errors=watch(page);
  await page.goto('./',{waitUntil:'networkidle'});
  await pause(page);
  await expect(page.locator('.scene-pm-label')).toBeVisible();
  const url=page.url();
  await choose(page,'Tối ưu chi phí');
  expect(page.url()).toBe(url);
  const title=page.locator('.viewport-title p');
  await expect(title).toContainText('1 Bio-Node / 1 Control Node / 1 Measurement Hub');
  await expect(page.locator('.scene-pm-label')).toHaveCount(0);
  await expect(page.locator('.hud-values')).not.toContainText('PM');
  await expect(page.locator('.tree-item')).toHaveCount(3);
  await shot(page,'20-compact');

  const metric=page.getByRole('combobox',{name:'Dữ liệu theo thời gian'});
  const names=await metric.locator('option').allTextContents();
  expect(names).toContain('Độ rọi');
  for(const absent of ['pH','PM2.5','Lưu lượng','Công suất','Thể tích dịch','O₂ đầu ra']) expect(names).not.toContain(absent);
  const seen=page.getByTestId('observations');
  await expect(seen).toContainText('Đo thủ công đầu mẻ');
  await expect(seen).toContainText('Không lắp cảm biến');
  await page.getByLabel('Giá trị đo').fill('7.4');
  await page.getByRole('button',{name:'Lưu số đo',exact:true}).click();
  await expect(seen).toContainText('7.40 · Đo thủ công · 0 phút trước');

  await page.getByRole('button',{name:'2 Bio-Node + 1 Control'}).click();
  await expect(title).toContainText('2 Bio-Node / 1 Control Node');
  await page.getByRole('button',{name:'Chu kỳ Hub',exact:true}).click();
  await expect(page.getByTestId('channels').locator('span')).toHaveCount(4);
  await expect(page.getByTestId('sessions')).toContainText('ENV-01');
  await page.getByRole('button',{name:'Dự toán BOM',exact:true}).click();
  await expect(page.getByTestId('cost-total')).toContainText('6.135.000');
  await shot(page,'21-compact-two-cultures');

  const inspector=page.locator('#inspector-sidebar');
  await inspector.getByLabel('Cụm thiết bị').selectOption('BN-003');
  const parts=await inspector.getByLabel('Chọn bộ phận').locator('option').evaluateAll(list=>list.map(o=>(o as HTMLOptionElement).value));
  for(const absent of ['mcu','temperature','light','lab','adc','level']) expect(parts).not.toContain(absent);
  await inspector.getByLabel('Chọn bộ phận').selectOption('controlLink');
  await expect(inspector.locator('.part-routes li')).toHaveText(['Hub điều khiển LED và bơm Control']);
  await shot(page,'22-control-link');
  await inspector.getByLabel('Cụm thiết bị').selectOption('HUB-01');
  await expect(inspector.getByTestId('environment')).toContainText('ppm');
  await page.getByRole('button',{name:'Tách cụm',exact:true}).click();
  await page.locator('#exploded-slider').fill('100');
  await page.waitForTimeout(500);
  await shot(page,'23-compact-exploded');
  await page.getByRole('button',{name:'Lắp ráp',exact:true}).click();
  await inspector.getByLabel('Chọn bộ phận').selectOption('ambientIntake');
  await expect(inspector.locator('.part-routes li')).toHaveText(['Đường lấy khí môi trường']);
  await page.getByRole('button',{name:'Đến bộ phận',exact:true}).first().click();
  await page.waitForTimeout(400);
  await shot(page,'24-compact-hub');

  await page.reload({waitUntil:'networkidle'});
  await pause(page);
  await expect(title).toContainText('1 Bio-Node / 1 Control Node');
  await choose(page,'Tiêu chuẩn');
  await expect(title).toContainText('3 Bio-Nodes / 1 Measurement Hub');
  await expect(page.locator('.scene-pm-label')).toBeVisible();
  await expect(page.locator('.tree-item')).toHaveCount(5);
  expect(errors).toEqual([]);
});
test('compact profile in the 2D fallback and on a phone',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('./?2d');
  await pause(page);
  await page.getByRole('button',{name:'Cài đặt',exact:true}).click();
  await choose(page,'Tối ưu chi phí');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('diagram-channels').locator('span')).toHaveCount(3);
  await expect(page.locator('.diagram-node')).toHaveCount(2);
  await shot(page,'25-compact-phone');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
