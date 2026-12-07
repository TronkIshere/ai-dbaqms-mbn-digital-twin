import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir:'./e2e', fullyParallel:false, workers:1, timeout:60000,
  reporter:'list', use:{
    ...devices['Desktop Chrome'],baseURL:'http://127.0.0.1:4174/demo/',
    viewport:{width:1440,height:920}, trace:'retain-on-failure',channel:process.env.CI?'chromium':'chrome',
    launchOptions:{args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']},
  },
  webServer:{ command:'node e2e/static.mjs', url:'http://127.0.0.1:4174/demo/', timeout:20000, reuseExistingServer:!process.env.CI },
});
