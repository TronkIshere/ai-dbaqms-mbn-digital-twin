import { expect, test, type Page } from '@playwright/test';

async function capture(page:Page,name:string) {
  await page.screenshot({path:'test-results/captures/'+name+'.png', animations:'disabled',timeout:30000});
}
async function pause(page:Page) {
  const button=page.getByRole('button',{name:'Tạm dừng',exact:true}).first();
  if(await button.isVisible()) await button.click();
}

// The 3D labels are projected by the camera. Measure them relative to the
// canvas center so opening the inspector can resize the canvas.
async function cameraAnchors(page:Page) {
  return page.locator('.viewport').evaluate(async viewport=>{
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    const canvas=viewport.querySelector('canvas')!.getBoundingClientRect();
    return Array.from(viewport.querySelectorAll('.scene-hub-label, .scene-pm-label'),label=>{
      const bounds=label.getBoundingClientRect();
      return [bounds.x+bounds.width/2-canvas.x-canvas.width/2,bounds.y+bounds.height/2-canvas.y-canvas.height/2];
    }).flat();
  });
}

for(const ortho of [false,true]) {
  test(`keeps the ${ortho?'orthographic':'perspective'} camera when selecting a component`,async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('./',{waitUntil:'networkidle'});
    await pause(page);
    const canvas=page.locator('canvas');
    await expect(page.locator('.scene-hub-label')).toBeVisible();
    if(ortho) {
      await page.getByRole('button',{name:'Cài đặt',exact:true}).click();
      await page.getByRole('checkbox',{name:'Chiếu trực giao',exact:true}).check();
      await page.keyboard.press('Escape');
      const width=(await canvas.boundingBox())!.width;
      await page.getByRole('button',{name:'Thu gọn bảng phải'}).click();
      await expect.poll(async ()=>(await canvas.boundingBox())!.width).toBeGreaterThan(width);
    }
    const box=(await canvas.boundingBox())!;
    const initial=await cameraAnchors(page);
    expect(initial).toHaveLength(4);
    const distance=async (from:number[])=>{
      const current=await cameraAnchors(page);
      return Math.hypot(...current.map((value,i)=>value-from[i]));
    };
    await page.mouse.move(box.x+box.width*.24,box.y+box.height*.65);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width*.37,box.y+box.height*.59,{steps:8});
    await page.mouse.up();
    await expect.poll(()=>distance(initial)).toBeGreaterThan(30);
    const rotated=await cameraAnchors(page);
    for(let step=0;step<3;step++) await page.mouse.wheel(0,-150);
    await expect.poll(()=>distance(rotated)).toBeGreaterThan(15);
    const adjusted=await cameraAnchors(page);

    await page.getByLabel('Mở rộng HUB-01').click();
    await page.locator('.tree-parts').getByRole('button',{name:'CO₂ đầu vào',exact:true}).click();
    await expect(page.locator('#inspector-sidebar .part-inspection h3')).toHaveText('CO₂ đầu vào');
    if(ortho) await expect.poll(async ()=>(await canvas.boundingBox())!.width).toBeLessThan(box.width);
    await expect.poll(()=>distance(adjusted)).toBeLessThan(6);

    await page.getByRole('button',{name:'Đến bộ phận',exact:true}).click();
    await expect.poll(()=>distance(adjusted)).toBeGreaterThan(30);
    const focused=await cameraAnchors(page);
    await page.getByRole('button',{name:'Vừa toàn hệ thống',exact:true}).click();
    await expect.poll(()=>distance(focused)).toBeGreaterThan(30);
  });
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
  const inspector=page.locator('#inspector-sidebar');
  await inspector.getByLabel('Cụm thiết bị').selectOption('HUB-01');
  await inspector.getByLabel('Chọn bộ phận').selectOption('co2in');
  await expect(inspector.locator('.part-inspection h3')).toHaveText('CO₂ đầu vào');
  await expect(inspector.locator('.part-routes li')).toHaveText(['Nhánh lấy mẫu khí']);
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
  const inspector=page.locator('#inspector-sidebar');
  await expect(inspector).toBeVisible();
  await inspector.getByLabel('Chọn bộ phận').selectOption('mcu');
  await expect(inspector.locator('.part-inspection h3')).toContainText('ESP32');
  await expect(inspector.locator('.part-routes li')).toHaveText(['Dây nguồn và tín hiệu']);
  await page.keyboard.press('Escape');
  const details=page.getByRole('button',{name:'Mở chi tiết bộ phận'});
  await expect(details).toBeVisible();
  await details.click();
  await inspector.getByLabel('Chọn bộ phận').selectOption('liquid');
  await expect(inspector.locator('.part-inspection h3')).toContainText('Chlorella vulgaris');
  await expect(inspector.locator('.part-routes li')).toHaveText(['Đường sục và xả chính']);
  await inspector.getByRole('button',{name:'Lắp lại bộ phận',exact:true}).click();
  await expect(inspector.locator('.part-routes')).toHaveCount(0);
  await expect(inspector.getByLabel('Chọn bộ phận')).toHaveValue('overview');
  await page.keyboard.press('Escape');
  await expect(details).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
