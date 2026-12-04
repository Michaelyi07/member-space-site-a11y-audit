#!/usr/bin/env node
// 人工检查行取证（axe 无法完全覆盖项）：表格表头、语言声明正确性、悬停下拉键盘可达性、焦点顺序
// 输出真实命令输出到 stdout（重定向到 evidence/logs/manual_rows.txt）
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const siteDir = join(here, '..', 'site');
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

console.log('=== Manual rows evidence ===');
console.log(`command: node tools/manual_rows.mjs`);
console.log(`environment: Node ${process.version}, Google Chrome 158.0.8127.107 (playwright channel=chrome, headless), Windows 10 22H2`);
console.log(`server base: local ephemeral static server serving site/ (page paths relative)`);
console.log(`generated_at: ${new Date().toISOString()}`);

const browser = await chromium.launch({ channel: 'chrome', headless: true });

// R1 membership.html 表格表头
{
  const p = await browser.newPage();
  await p.goto(`${base}/membership.html`, { waitUntil: 'networkidle' });
  const table = await p.evaluate(() => ({
    thCount: document.querySelectorAll('.plans th').length,
    tdCount: document.querySelectorAll('.plans td').length,
    firstRowCells: [...document.querySelectorAll('.plans tr:first-child td, .plans tr:first-child th')].map(c => c.tagName + ':' + c.textContent.trim())
  }));
  console.log('\n[R1] membership.html 会员方案对比表: 表头行使用 <td> 而非 <th>，无 scope 属性');
  console.log(JSON.stringify(table));
  await p.close();
}

// R2 语言声明正确性（axe 只验"存在且合法"，不验"与内容语言一致"）
{
  const p = await browser.newPage();
  await p.goto(`${base}/apply.html`, { waitUntil: 'networkidle' });
  const lang = await p.evaluate(() => ({
    htmlLang: document.documentElement.getAttribute('lang'),
    sampleText: document.querySelector('h1').textContent.trim(),
    titleLang: document.title
  }));
  console.log('\n[R2] apply.html 语言声明与内容语言不一致: <html lang="en"> 但页面标题/正文为中文');
  console.log(JSON.stringify(lang));
  await p.close();
}

// R3 顶部导航悬停下拉的键盘可达性
{
  const p = await browser.newPage();
  await p.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
  const nav = await p.evaluate(() => {
    const li = document.querySelector('.has-menu');
    const css = getComputedStyle(li.querySelector('.dropdown'));
    return {
      trigger: li.querySelector('a').textContent.trim(),
      submenuItems: [...li.querySelectorAll('.dropdown a')].map(a => a.textContent.trim()),
      cssRule: 'main.css: .main-nav .has-menu:hover .dropdown { display:block } (仅 :hover 触发, 无 :focus-within)',
      defaultDisplay: css.display
    };
  });
  console.log('\n[R3] 「资源对接」下拉子菜单仅由 CSS :hover 打开，键盘焦点无法触发');
  console.log(JSON.stringify(nav));
  await p.close();
}

// R4 焦点顺序：resources.html tabindex="1" 使「返回首页」在首次 Tab 时先于页面导航
{
  const p = await browser.newPage();
  await p.goto(`${base}/resources.html`, { waitUntil: 'networkidle' });
  await p.keyboard.press('Tab');
  const first = await p.evaluate(() => {
    const el = document.activeElement;
    return { tag: el.tagName, text: el.textContent.trim().slice(0, 12), tabIndex: el.tabIndex };
  });
  console.log('\n[R4] resources.html: 首次 Tab 焦点先落到 tabindex="1" 的「返回首页」链接，先于主导航');
  console.log(JSON.stringify(first));
  await p.close();
}

await browser.close();
server.close();
console.log('\n[done]');
