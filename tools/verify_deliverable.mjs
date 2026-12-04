#!/usr/bin/env node
// 交付物完整性自检 v2：AC1(7 份扫描 JSON) / AC2(走查记录+原始日志) / AC3(逐条问题 SC 编号)
// + 离线确定性交叉复核（不依赖浏览器/网络：从 site/ 源码重计 image-alt 与 axe JSON 对账）
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const fails = [];
const ok = (cond, msg) => console.log((cond ? '[PASS] ' : '[FAIL] ') + msg) || (cond || fails.push(msg));

// AC1: 7 页扫描 JSON，含工具版本与时间戳，violations 结构完整且与 summary 自洽
const EXPECT = ['index.html', 'spaces.html', 'membership.html', 'resources.html', 'events.html', 'apply.html', 'contact.html'];
let totalViolations = 0;
const jsonByPage = {};
for (const page of EXPECT) {
  const f = join(root, 'scans', page.replace('.html', '') + '.axe.json');
  try {
    const d = JSON.parse(await readFile(f, 'utf8'));
    ok(d.tool?.name === 'axe-core' && !!d.tool?.version, `AC1 ${page}: 扫描 JSON 存在, tool=${d.tool?.name}@${d.tool?.version}, scanned_at=${d.scanned_at?.slice(0, 19)}`);
    const real = d.result?.violations?.length;
    ok(Array.isArray(d.result?.violations) && real === d.summary?.violations, `AC1 ${page}: violations 结构完整且与 summary 自洽 (${real} 条规则实例)`);
    totalViolations += d.summary?.violations || 0;
    jsonByPage[page] = d;
  } catch (e) { ok(false, `AC1 ${page}: 读取失败 ${e.message}`); }
}
ok(totalViolations === 33, `AC1 违规规则实例总数 = ${totalViolations} (报告 §3 口径 33)`);

// 离线确定性交叉复核 ①：从 site/ 源码重计"缺 alt 的 <img>"，与 image-alt 违规节点数对账
let srcMissingAlt = 0, jsonImageAltNodes = 0;
for (const page of EXPECT) {
  const html = await readFile(join(root, 'site', page), 'utf8');
  const imgs = html.match(/<img\b[^>]*>/g) || [];
  const missing = imgs.filter(t => !/\balt=/.test(t)).length;
  const axeNodes = jsonByPage[page].result.violations.find(v => v.id === 'image-alt')?.nodes.length || 0;
  if (missing !== axeNodes) ok(false, `XCHECK ${page}: 源码缺 alt ${missing} != axe image-alt 节点 ${axeNodes}`);
  srcMissingAlt += missing; jsonImageAltNodes += axeNodes;
}
ok(srcMissingAlt === jsonImageAltNodes && srcMissingAlt === 15,
  `XCHECK 源码重计缺 alt <img> = ${srcMissingAlt}, axe image-alt 节点合计 = ${jsonImageAltNodes} (issues.md I1 口径 15, 全程离线无浏览器)`);

// 离线确定性交叉复核 ②：8 类规则 → SC 映射与 issues.md 引用一致性（规则 id → 权威 SC）
const RULE_SC = {
  'image-alt': '1.1.1', 'link-name': '2.4.4', 'color-contrast': '1.4.3',
  'html-has-lang': '3.1.1', 'tabindex': '2.4.3', 'heading-order': '1.3.1'
};
{
  const issues = await readFile(join(root, 'issues.md'), 'utf8');
  const ids = [...issues.matchAll(/^## (I\d+)/gm)].map(m => m[1]);
  // AC3 机制级：逐条问题（I1..I13 各自章节内）必须含 SC 编号
  let perIssueOk = 0;
  for (let i = 0; i < ids.length; i++) {
    const start = issues.indexOf(`## ${ids[i]}`);
    const end = i + 1 < ids.length ? issues.indexOf(`## ${ids[i + 1]}`) : issues.length;
    const section = issues.slice(start, end);
    const has = /SC \d+\.\d+\.\d+/.test(section);
    if (has) perIssueOk++; else ok(false, `AC3 ${ids[i]}: 章节内未找到 SC 编号`);
  }
  ok(perIssueOk === ids.length, `AC3 逐条机制校验: ${perIssueOk}/${ids.length} 条问题章节内各自含 SC 编号（非聚合计数）`);
  // axe 规则 → SC 映射抽验（对 issues.md 引用）
  for (const [rule, sc] of Object.entries(RULE_SC)) {
    const inJson = EXPECT.some(p => jsonByPage[p].result.violations.some(v => v.id === rule));
    if (!inJson) continue;
    const scTagged = EXPECT.some(p => (jsonByPage[p].result.violations.find(v => v.id === rule) || {}).tags?.some(t => t === 'wcag' + sc.replace('.', '').replace('.', '') || t === `wcag${sc.split('.')[0]}${sc.split('.')[1]}${sc.split('.')[2]}`));
    const cited = issues.includes(sc);
    ok(cited, `XCHECK 规则 ${rule} 对应 SC ${sc}: ${scTagged ? 'axe 规则 tag 含该 SC,' : 'issues.md 引用含该 SC'}`);
  }
}

// AC2: 走查记录 + 原始日志
{
  const wt = await readFile(join(root, 'walkthrough', 'nvda-walkthrough.md'), 'utf8');
  ok(wt.includes('第一遍') && wt.includes('第二遍') && wt.includes('NVDA 2026.3.2'), 'AC2 walkthrough/nvda-walkthrough.md 含两遍走查与环境版本');
  const log = await readFile(join(root, 'evidence', 'logs', 'nvda_full.log'), 'utf8');
  const speechCount = (log.match(/IO - speech\.speech\.speak/g) || []).length;
  ok(speechCount >= 300, `AC2 evidence/logs/nvda_full.log 播报条数 = ${speechCount} (>=300)`);
}

// 点名文件比对（标准③）
{
  const names = ['report.md', 'issues.md', 'README.md', 'walkthrough/nvda-walkthrough.md', 'evidence/logs/nvda_full.log',
    'evidence/logs/manual_rows.txt', 'evidence/logs/contrast_check.txt', 'evidence/logs/verify_output.txt',
    'scans/manual_checks.json', 'tools/scan_axe.mjs', 'tools/manual_rows.mjs', 'tools/contrast_check.py', 'tools/verify_deliverable.mjs', 'tools/serve.mjs'];
  for (const n of names) {
    try { await readFile(join(root, n), 'utf8'); ok(true, `点名文件存在: ${n}`); }
    catch { ok(false, `点名文件存在: ${n}`); }
  }
}

console.log('\n' + (fails.length === 0 ? 'ALL CHECKS PASSED' : `${fails.length} CHECK(S) FAILED`));
process.exit(fails.length === 0 ? 0 : 1);
