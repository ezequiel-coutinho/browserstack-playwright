// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const dotenv = require('dotenv');
const path = require('path');

// Carrega as variáveis de ambiente do arquivo .env
dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * Função auxiliar para gerar o wsEndpoint do BrowserStack
 * @param {string} browserName 
 * @param {string} os 
 * @param {string} osVersion 
 */
function getBrowserStackEndpoint(browserName, os, osVersion) {
  const username = process.env.BROWSERSTACK_USERNAME;
  const accessKey = process.env.BROWSERSTACK_ACCESS_KEY;

  if (!username || !accessKey) {
    return undefined;
  }

  const caps = {
    'browser': browserName,
    'browser_version': 'latest',
    'os': os,
    'os_version': osVersion,
    'name': 'Playwright Test - Beautiful Bardeen',
    'build': 'playwright-build-websocket',
    'browserstack.username': username,
    'browserstack.accessKey': accessKey,
    'browserstack.debug': 'true',         // Ativa screenshot de depuração no painel
    'browserstack.console': 'info',       // Captura logs do console
    'browserstack.networkLogs': 'true'    // Captura logs de rede
  };

  return `wss://cdp.browserstack.com/playwright?caps=${encodeURIComponent(JSON.stringify(caps))}`;
}

const bsChromeEndpoint = getBrowserStackEndpoint('chrome', 'Windows', '11');
const bsSafariEndpoint = getBrowserStackEndpoint('playwright-webkit', 'OS X', 'Sonoma');
const bsFirefoxEndpoint = getBrowserStackEndpoint('playwright-firefox', 'Windows', '10');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1, // Usando 1 worker para garantir execuções limpas em sequência na nuvem
  reporter: [
    ['html'],
    ...(process.env.N8N_WEBHOOK_URL ? [['./tests/n8n-reporter.js']] : [])
  ],
  use: {
    trace: 'on-first-retry',
  },

  projects: [
    /* 🖥️ Projetos Locais */
    {
      name: 'local-chromium',
      metadata: {
        os: 'Local (Windows)',
        osVersion: '11/10',
        browserName: 'Chromium',
        browserVersion: 'Local'
      },
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'local-firefox',
      metadata: {
        os: 'Local (Windows)',
        osVersion: '11/10',
        browserName: 'Firefox',
        browserVersion: 'Local'
      },
      use: { ...devices['Desktop Firefox'] },
    },

    /* ☁️ Projetos na Nuvem do BrowserStack (Disparados apenas se as credenciais existirem) */
    ...(bsChromeEndpoint ? [{
      name: 'bs-windows-chrome',
      metadata: {
        os: 'Windows',
        osVersion: '11',
        browserName: 'Chrome',
        browserVersion: 'latest'
      },
      use: {
        connectOptions: {
          wsEndpoint: bsChromeEndpoint,
        },
      },
    }] : []),

    ...(bsSafariEndpoint ? [{
      name: 'bs-osx-safari',
      metadata: {
        os: 'OS X',
        osVersion: 'Sonoma',
        browserName: 'Safari',
        browserVersion: 'latest'
      },
      use: {
        connectOptions: {
          wsEndpoint: bsSafariEndpoint,
        },
      },
    }] : []),

    ...(bsFirefoxEndpoint ? [{
      name: 'bs-windows-firefox',
      metadata: {
        os: 'Windows',
        osVersion: '10',
        browserName: 'Firefox',
        browserVersion: 'latest'
      },
      use: {
        connectOptions: {
          wsEndpoint: bsFirefoxEndpoint,
        },
      },
    }] : []),
  ],
});
