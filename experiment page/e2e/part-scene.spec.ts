import { expect, test } from '@playwright/test';

test('picks culture through the vessel wall, moves it, and returns it to the viewport',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Tạm dừng',exact:true}).first().click();

  const viewport=page.locator('.viewport');
  const firstNode=viewport.getByRole('button',{name:'BN-002',exact:true});
  const secondNode=viewport.getByRole('button',{name:'BN-003',exact:true});
  await expect(firstNode).toBeVisible();
  await viewport.press('1');
  await expect(page.locator('.camera-pick select')).toHaveValue('front');

  // The camera command is accepted before WebGL projects the labels in the new view.
  const frontLabels=firstNode.or(secondNode);
  await expect.poll(()=>frontLabels.evaluateAll(labels=>{
    const [first,second]=labels.map(label=>label.getBoundingClientRect());
    if(labels.length!==2||!first.height||!second.height) return Infinity;
    return Math.abs((first.y+first.height/2)-(second.y+second.height/2));
  }),{timeout:15_000,message:'3D labels align in the rendered front view'}).toBeLessThan(2);

  const first=(await firstNode.boundingBox())!;
  const second=(await secondNode.boundingBox())!;
  // Both labels sit at the same depth in the front view, 2.55 model units apart.
  const spacing=(second.x+second.width/2-first.x-first.width/2)/2.55;
  const x=first.x+first.width/2;
  const y=first.y+first.height/2+1.64*spacing;
  const culture=viewport.locator('.scene-target[data-owner="BN-002"][data-part="liquid"]');
  await page.mouse.move(x,y);
  await expect(viewport.locator('.hover-detail')).toContainText('Môi trường nuôi');
  await page.mouse.click(x,y);
  await expect(culture).toBeVisible();
  await expect.poll(async()=>((await culture.boundingBox())?.y??y)).toBeLessThan(y-14);

  await firstNode.click();
  await expect(culture).toHaveCount(0);
  await expect.poll(async()=>{
    await page.mouse.move(x,y+spacing*.5);
    await page.mouse.move(x,y);
    return (await viewport.locator('.hover-detail').allTextContents()).join(' ');
  }).toContain('Môi trường nuôi');
  await page.mouse.click(x,y);
  await expect(culture).toBeVisible();
});
