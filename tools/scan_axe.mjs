#!/usr/bin/env node
// axe-core 扫描 7 个官网页面，逐页保存原始 JSON（含工具版本与日期）
// 用法: node tools/scan_axe.mjs [siteDir] [outDir]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axeVersion = require('axe-core/package.json').version;
const here = dirname(fileURLToPath(import.meta.url));
const siteDir = process.argv[2] || join(here, '..', 'site');
const outDir = process.argv[3] || join(here, '..', 'scans');

const PAGES = ['index.html', 'spaces.html', 'membership.html', 'resources.html', 'events.html', 'apply.html', 'contact.html'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };

// 极简静态服务器（仅本地回环）
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const file = join(siteDir, p);
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const browser = await chromium.launch({ channel: 'chrome', headless: true });

console.log(`axe-core ${axeVersion}, base=${base}`);
for (const page of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/${page}`, { waitUntil: 'networkidle' });
  await p.addScriptTag({ content: axeSource });
  const result = await p.evaluate(() => window.axe.run(document, {
    resultTypes: ['violations', 'passes', 'incomplete', 'inapplicable'],
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }
  }));
  // 归一化 axe 原始输出的 url 元数据为页名（本地临时端口不影响扫描结果本体）
  result.url = `${page} (local static server via tools/serve.mjs)`;
  const out = {
    page,
    url: `${page} (local static server via tools/serve.mjs, ephemeral port)`,
    scanned_at: new Date().toISOString(),
    tool: { name: 'axe-core', version: axeVersion },
    tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
    summary: {
      violations: result.violations.length,
      passes: result.passes.length,
      incomplete: result.incomplete.length,
      inapplicable: result.inapplicable.length
    },
    result
  };
  const outfile = join(outDir, page.replace('.html', '') + '.axe.json');
  await readFile(outfile, 'utf8').catch(() => null); // ensure dir exists target
  await (await import('node:fs/promises')).writeFile(outfile, JSON.stringify(out, null, 2));
  console.log(`${page}: violations=${out.summary.violations} incomplete=${out.summary.incomplete} passes=${out.summary.passes} -> ${outfile}`);
  await ctx.close();
}
await browser.close();
server.close();
