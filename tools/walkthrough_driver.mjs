#!/usr/bin/env node
// NVDA 走查驱动器：通过 CDP 向 Chrome 发送真实按键序列，每步记录时间戳到 actions.jsonl
// 用法: node tools/walkthrough_driver.mjs <passName> <stepsJsonFile>
import { chromium } from 'playwright-core';
import { appendFileSync } from 'node:fs';

const pass = process.argv[2];
const steps = JSON.parse(await import('node:fs').then(m => m.readFileSync(process.argv[3], 'utf8')));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = browser.contexts()[0];
const page = ctx.pages().find(p => p.url().includes('apply.html')) || ctx.pages()[0];
console.log('page:', page.url());

const log = (action, detail) => {
  const line = JSON.stringify({ ts: new Date().toISOString(), pass, action, detail });
  appendFileSync(process.env.ACTIONS_LOG || 'walkthrough/actions.jsonl', line + '\n');
  console.log(new Date().toISOString().slice(11, 23), action, detail || '');
};

for (const step of steps) {
  if (step.wait) { await page.waitForTimeout(step.wait); continue; }
  if (step.log) { log('marker', step.log); continue; }
  if (step.type) {
    log('type', step.type);
    await page.keyboard.type(step.type, { delay: 40 });
  } else if (step.key) {
    log('press', step.key);
    await page.keyboard.press(step.key);
  } else if (step.click) {
    log('click', step.click);
    await page.click(step.click);
  }
  await page.waitForTimeout(step.pause || 700);
}
await browser.close();
