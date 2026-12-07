import { expect, test, type Page } from '@playwright/test';

async function capture(page:Page,name:string) {
  await page.screenshot({path:'test-results/captures/'+name+'.png', animations:'disabled',timeout:30000});
}
async function pause(page:Page) {
  const button=page.getByRole('button',{name:'Tạm dừng',exact:true}).first();
  if(await button.isVisible()) await button.click();
}
test('static subpath, WebGL assembly, views and live interfaces', async ({page})=>{
  const errors:string[]=[];
  const failed:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))failed.push(r.url());});
  await page.goto('./',{waitUntil:'networkidle'});
  await expect(page.getByRole('heading',{name:'Mô hình lắp ráp'})).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible();
  await pause(page);
  await capture(page,'01-assembled');
  await page.getByRole('button',{name:'Tách cụm',exact:true}).click();
  await page.locator('#exploded-slider').fill('100');
  await expect(page.locator('#exploded-slider')).toHaveValue('100');
  await page.waitForTimeout(500);
  await capture(page,'02-exploded');
  await page.getByLabel('Chế độ xem').selectOption('xray');
  await expect(page.locator('.view-indicator')).toHaveText('X-quang');
  await capture(page,'03-xray');
  await page.getByLabel('Chế độ xem').selectOption('assembled');
  await page.getByRole('button',{name:'Đến bộ phận',exact:true}).click();
  await capture(page,'04-bio-node-detail');
  await page.getByRole('button',{name:'Vừa toàn hệ thống',exact:true}).click();
  await page.getByRole('button',{name:'Chu kỳ Hub',exact:true}).click();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await capture(page,'05-hub-sampling');
  await page.getByLabel('Mở rộng HUB-01').click();
  await page.locator('.tree-parts').getByRole('button',{name:'CO₂ đầu vào',exact:true}).click();
  await page.getByLabel('Thay linh kiện').selectOption('scd40');
  await page.getByRole('button',{name:'Áp dụng cấu hình',exact:true}).click();
  await expect(page.locator('.kv')).toContainText('SCD40');
  await capture(page,'06-hardware-replacement');
  await page.getByRole('button',{name:'Kịch bản',exact:true}).click();
  await page.getByRole('button',{name:'Bảo trì mẻ nuôi',exact:true}).click();
  await page.getByRole('button',{name:'Bảo trì',exact:true}).click();
  await page.getByRole('button',{name:'Áp dụng',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Bổ sung nước');
  await capture(page,'07-culture-maintenance');
  await page.getByRole('button',{name:'API mô phỏng',exact:true}).click();
  await expect(page.locator('.api-route')).toContainText('/api/v1/telemetry');
  await expect(page.locator('.json')).toContainText('SIMULATED');
  await capture(page,'08-api-inspector');
  expect(failed).toEqual([]);
  expect(errors).toEqual([]);
});

test('mobile drawers, 2D fallback and accessible interactions',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('./?2d');
  await expect(page.getByTestId('diagram')).toBeVisible();
  await pause(page);
  await capture(page,'09-mobile');
  await page.getByRole('button',{name:'Kiến trúc hệ thống',exact:true}).click();
  await expect(page.locator('#system-sidebar')).toBeVisible();
  await page.getByRole('button',{name:'Hiển thị lớp',exact:true}).click();
  await page.getByRole('checkbox',{name:'Vỏ bình',exact:true}).uncheck();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('diagram').getByRole('button',{name:'BN-001',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Bảng thông tin',exact:true}).click();
  await expect(page.locator('#inspector-sidebar')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
