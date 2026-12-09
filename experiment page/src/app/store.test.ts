import { afterEach, expect, it } from 'vitest';
import { useApp } from './store';

afterEach(()=>useApp.setState(useApp.getInitialState()));

it('returns a selected part in place while preserving the camera and global exploded view',()=>{
  const store=useApp.getState();
  store.go('exploded');
  store.frame('front');
  const {cameraRevision,explosion}=useApp.getState();
  store.focus('HUB-01','co2in');
  store.clearPart();
  expect(useApp.getState()).toMatchObject({
    selectedNode:'HUB-01',component:'hub',mode:'exploded',camera:'front',cameraRevision,explosion,
  });
});

it('keeps a selected owner during topology edits and clears a part when its owner is removed',()=>{
  const store=useApp.getState();
  store.resize('hubs',2);
  store.focus('HUB-02','mcu');
  store.resize('count',4);
  expect(useApp.getState()).toMatchObject({selectedNode:'HUB-02',component:'mcu'});
  store.resize('hubs',1);
  expect(useApp.getState()).toMatchObject({selectedNode:'BN-001',component:'overview'});
});
