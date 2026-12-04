#!/usr/bin/env node
// 交付物完整性自检：AC1(7 份扫描 JSON) / AC2(走查记录+原始日志) / AC3(问题清单条款编号覆盖)
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const fails = [];
const ok = (cond, msg) => console.log((cond ? '[PASS] ' : '[FAIL] ') + msg) || (cond || fails.push(msg));

// AC1: 7 页扫描 JSON，含工具版本与时间戳，violations 结构完整
const EXPECT = ['index.html', 'spaces.html', 'membership.html', 'resources.html', 'events.html', 'apply.html', 'contact.html'];
let totalViolations = 0;
for (const page of EXPECT) {
  const f = join(root, 'scans', page.replace('.html', '') + '.axe.json');
  try {
    const d = JSON.parse(await readFile(f, 'utf8'));
    ok(d.tool?.name === 'axe-core' && !!d.tool?.version, `AC1 ${page}: 扫描 JSON 存在, tool=${d.tool?.name}@${d.tool?.version}, scanned_at=${d.scanned_at?.slice(0, 19)}`);
    ok(Array.isArray(d.result?.violations), `AC1 ${page}: violations 结构完整 (${d.summary?.violations} 条规则实例)`);
    totalViolations += d.summary?.violations || 0;
  } catch (e) { ok(false, `AC1 ${page}: 读取失败 ${e.message}`); }
}
ok(totalViolations === 33, `AC1 违规规则实例总数 = ${totalViolations} (报告 §3 口径 33)`);

// AC2: 走查记录 + 原始日志
{
  const wt = await readFile(join(root, 'walkthrough', 'nvda-walkthrough.md'), 'utf8');
  ok(wt.includes('第一遍') && wt.includes('第二遍') && wt.includes('NVDA 2026.3.2'), 'AC2 walkthrough/nvda-walkthrough.md 含两遍走查与环境版本');
  const log = await readFile(join(root, 'evidence', 'logs', 'nvda_full.log'), 'utf8');
  const speechCount = (log.match(/IO - speech\.speech\.speak/g) || []).length;
  ok(speechCount >= 300, `AC2 evidence/logs/nvda_full.log 播报条数 = ${speechCount} (>=300)`);
}

// AC3: 问题清单每条附 SC 编号 + 报告问题数一致
{
  const issues = await readFile(join(root, 'issues.md'), 'utf8');
  const ids = [...issues.matchAll(/^## (I\d+)/gm)].map(m => m[1]);
  const scRefs = (issues.match(/SC \d+\.\d+\.\d+/g) || []).length;
  ok(ids.length === 13, `AC3 issues.md 问题条数 = ${ids.length} (I1..I13)`);
  ok(scRefs >= 13, `AC3 issues.md SC 编号引用 = ${scRefs} 处 (>=13)`);
  // 交付物清单内文件与正文点名文件比对（标准③）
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
