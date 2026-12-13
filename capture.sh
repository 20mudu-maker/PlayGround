#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the screenshot output directory}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');

let browser;
let exitCode = 1;
try {
  new URL(url);
  const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (process.platform === 'linux') {
    process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim();
  }

  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    console.error(`Browser launch failed: ${error.message}`);
    exitCode = 75;
    throw error;
  }

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    let page;
    try {
      page = await browser.newPage({ viewport: { width, height } });
    } catch (error) {
      console.error(`Browser page creation failed (${name}): ${error.message}`);
      exitCode = 75;
      throw error;
    }
    page.setDefaultTimeout(30000);

    let response;
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    } catch (error) {
      console.error(`Navigation failed (${name}): ${error.message}`);
      exitCode = 75;
      throw error;
    }

    const status = response?.status();
    if (!response?.ok()) {
      console.error(`Preview returned HTTP ${status ?? 'no response'} (${name}).`);
      exitCode = !status || status === 408 || status === 429 || status >= 500 ? 75 : 1;
      throw new Error('Preview response was not successful');
    }

    try {
      await page.waitForFunction(() => {
        return document.readyState === 'complete'
          && document.body?.getBoundingClientRect().height > 0
          && document.querySelectorAll('#phases .phase').length === 6
          && document.querySelectorAll('.board .zone').length === 14;
      }, null, { timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
    } catch (error) {
      console.error(`Rendered game content failed (${name}): ${error.message}`);
      exitCode = 1;
      throw error;
    }

    try {
      await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 });
    } catch (error) {
      console.error(`Screenshot failed (${name}): ${error.message}`);
      exitCode = browser.isConnected() ? 1 : 75;
      throw error;
    }

    console.log(`Captured ${name} at ${width}x${height}: ${join(output, `final-${name}.png`)}`);
    await page.close();
  }
  exitCode = 0;
} catch (error) {
  console.error(error.message);
} finally {
  if (browser) {
    try {
      await browser.close();
    } catch (error) {
      console.error(`Browser close failed: ${error.message}`);
      if (exitCode === 0) exitCode = 75;
    }
  }
}
process.exitCode = exitCode;
NODE
