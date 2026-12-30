import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  use: {
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    baseURL: 'http://127.0.0.1:4189/',
    reducedMotion: 'reduce',
    viewport: { width: 1366, height: 820 },
  },
  workers: 1,
})
