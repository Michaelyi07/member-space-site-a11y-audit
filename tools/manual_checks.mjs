#!/usr/bin/env node
// 人工检查项的程序化取证：语言声明、焦点顺序（真实 Tab 序列）、键盘可达性、表单错误标记
// axe 无法完全覆盖的三项（语言声明正确性 / 焦点顺序 / 键盘可达性）在此逐页取证
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { writeFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const siteDir = process.argv[2] || join(here, '..', 'site');
const outFile = process.argv[3] || join(here, '..', 'scans', 'manual_checks.json');

const PAGES = ['index.html', 'spaces.html', 'membership.html', 'resources.html', 'events.html', 'apply.html', 'contact.html'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };

const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const data = await readFile(join(siteDir, p));
    res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('nf'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const out = { generated_at: new Date().toISOString(), browser: 'Google Chrome (playwright channel=chrome, headless)', pages: {} };

for (const page of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/${page}`, { waitUntil: 'networkidle' });

  // 1) 语言声明：html lang 属性 + 正文抽样首句
  const langInfo = await p.evaluate(() => ({
    htmlLang: document.documentElement.getAttribute('lang'),
    firstHeading: document.querySelector('h1')?.textContent?.trim() || null,
    title: document.title
  }));

  // 2) 真实 Tab 焦点序列（键盘逐次 Tab，记录 activeElement）
  await p.keyboard.press('Tab');
  const focusSeq = [];
  for (let i = 0; i < 40; i++) {
    focusSeq.push(await p.evaluate(() => {
      const el = document.activeElement;
      const tag = el.tagName.toLowerCase();
      const name = el.getAttribute('aria-label') || (tag === 'a' ? el.textContent.trim().slice(0, 20) : el.getAttribute('placeholder') || '');
      return `${tag}[${el.getAttribute('class') || ''}] "${name}" ${el.tabIndex > 0 ? 'tabIndex=' + el.tabIndex : ''}`;
    }));
    const again = await p.evaluate(() => document.activeElement.tagName);
    if (!again) break;
    await p.keyboard.press('Tab');
    const stuck = await p.evaluate(() => document.activeElement === document.body);
    if (stuck) break;
  }

  // 3) 键盘可达性：悬停子菜单项是否可聚焦（resources 之外的页面含下拉）
  const dropdownCheck = await p.evaluate(() => {
    const li = document.querySelector('.has-menu');
    if (!li) return null;
    const items = [...li.querySelectorAll('.dropdown a')];
    return {
      dropdownTrigger: li.querySelector('a')?.textContent?.trim(),
      items: items.map(a => ({ text: a.textContent.trim(), focusable: a.offsetParent !== null && a.tabIndex >= 0 })),
      cssOpenRule: getComputedStyle(li.querySelector('.dropdown')).display
    };
  });

  // 4) 表单错误与成功提示的标记（apply 页）
  let formMarkup = null;
  if (page === 'apply.html') {
    formMarkup = await p.evaluate(() => ({
      errorBoxes: [...document.querySelectorAll('.error-msg')].map(e => ({
        id: e.id, role: e.getAttribute('role'), ariaLive: e.getAttribute('aria-live'),
        ariaDescribedbyTargets: [...document.querySelectorAll('[aria-describedby]')].map(x => x.id)
      })),
      success: (() => { const s = document.getElementById('form-success'); return { role: s.getAttribute('role'), ariaLive: s.getAttribute('aria-live') }; })(),
      unlabelledInputs: [...document.querySelectorAll('input,select,textarea')].filter(i => {
        if (!i.id) return true;
        return !document.querySelector(`label[for="${CSS.escape(i.id)}"]`);
      }).map(i => ({ tag: i.tagName.toLowerCase(), name: i.name, placeholder: i.placeholder || null, id: i.id || null }))
    }));
  }

  out.pages[page] = { langInfo, tabFocusSequence: focusSeq, dropdownCheck, formMarkup };
  await ctx.close();
}

await browser.close();
server.close();
await writeFile(outFile, JSON.stringify(out, null, 2));
console.log('written:', outFile);
for (const [pg, v] of Object.entries(out.pages)) {
  console.log(`${pg}: lang="${v.langInfo.htmlLang}" tabStops=${v.tabFocusSequence.length}${v.formMarkup ? ' formMarkup=yes' : ''}`);
}
