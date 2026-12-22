const fs = require('node:fs');
const path = require('node:path');
const { defineConfig } = require('@playwright/test');

// Логин и пароль берутся из файла .env рядом с этим конфигом (DEOVR_USER, DEOVR_PASSWORD).
// Если файла нет, тест ждёт ручного входа в окне браузера.
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

module.exports = defineConfig({
  testDir: './tests',
  timeout: 75_000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  preserveOutput: 'never',
  use: {
    baseURL: 'https://deovr.com',
    channel: 'chromium',
    // Браузер открывается в видимом окне (без headless).
    //headless: true,
    headless: false,
    launchOptions: { slowMo: 100 },
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    actionTimeout: 15_000,
    navigationTimeout: 35_000,
    video: 'off',
    trace: 'off',
    screenshot: 'off',
  },
});
