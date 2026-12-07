// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Sidebar } from './Sidebar';
import { useApp } from './store';

afterEach(()=>{
  cleanup();
  useApp.getState().set('treeTab','system');
  useApp.getState().layerPreset('reset');
});
it('hides a visual layer while leaving clock, valve state and telemetry untouched',()=>{
  const before=useApp.getState().sim;
  render(<Sidebar mobileClose={()=>{}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Hiển thị lớp'}));
  const field=screen.getByRole('checkbox',{name:'Vỏ bình'}) as HTMLInputElement;
  expect(field.checked).toBe(true);
  fireEvent.click(field);
  expect(field.checked).toBe(false);
  expect(useApp.getState().sim).toBe(before);
});
