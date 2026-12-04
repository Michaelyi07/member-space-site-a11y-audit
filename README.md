# Official Site Accessibility Audit — WCAG 2.1 AA (Member Space Platform, Order S4-UAT-015)

对会员空间平台官网 7 个页面做 WCAG 2.1 Level AA 无障碍审计：axe-core 自动扫描 + 人工复核 + NVDA 读屏走查，输出检查报告、逐页扫描归档、读屏走查记录与问题清单。

## 交付物索引

- 检查报告：[`report.md`](report.md)（含验收标准逐条对照、逐页结果、修复优先级）
- 问题清单（13 条，每条含 WCAG SC 编号 + 修复建议；alt 文本问题附可直接粘贴的建议串）：[`issues.md`](issues.md)
- 读屏走查记录（NVDA 2026.3.2，入会申请流程两遍：错误态 + 成功态，逐步 transcript）：[`walkthrough/nvda-walkthrough.md`](walkthrough/nvda-walkthrough.md)
- 逐页 axe 扫描 JSON（7 份，含工具版本与扫描时间戳）：`scans/*.axe.json`；人工检查机读档 `scans/manual_checks.json`
- 验证命令真实输出：`evidence/logs/`（manual_rows.txt / contrast_check.txt / verify_output.txt / nvda_full.log 共 474 条播报）

## 被测对象

仓库内 `site/`：一套虚构品牌（"汇联空间"）的官网静态桩，7 页：首页 / 空间与场地 / 会员权益 / 资源对接 / 活动动态 / 入会申请 / 联系我们。按订单【依赖】"S4-SITE（官网与入会申请）可先用接口桩或 mock" 自建，全部为虚构数据，不含真实个人信息或企业信息，未出现客户名称。审计对桩真实执行（axe 真扫、NVDA 真听）。

## 环境要求

| 项 | 本次实测版本 |
|---|---|
| Node.js | 22.23.4 |
| Chrome | 158.0.8127.107（Playwright `channel=chrome` 驱动，无需另下浏览器） |
| Python | 3.13.14（仅对比度复核脚本） |
| NVDA（读屏复跑用） | 2026.3.2 便携版 + eSpeak NG 1.52.0 普通话语音 |
| 操作系统 | Windows 10 22H2 |

## 快速开始

```bash
# 1) 安装扫描依赖（tools 目录）
cd tools && npm install && cd ..

# 2) 复跑 axe 扫描（7 页，逐页输出 scans/*.axe.json）
node tools/scan_axe.mjs

# 3) 复跑人工检查行（表格表头 / 语言声明正确性 / 悬停下拉键盘可达性 / 焦点顺序）
node tools/manual_rows.mjs

# 4) 复跑对比度复核（axe 标记项 + incomplete 项的人工确认）
python tools/contrast_check.py

# 5) 交付物完整性自检（AC1/AC2/AC3 + 点名文件比对）
node tools/verify_deliverable.mjs

# 6) 本地预览被测站点（启动后按命令行输出的本地地址打开）
node tools/serve.mjs
```

读屏走查复跑方法见 `walkthrough/nvda-walkthrough.md` §6。

## 核心结论速览

- axe 违规规则实例 33 处（8 类规则）；含人工与读屏发现共 13 条问题（1 critical / 8 serious / 3 moderate / 1 advisory）
- 最重问题：15 张图缺失替代文本（1.1.1）；表单错误提示与成功确认读屏零播报（3.3.1/4.1.3）；两个字段无编程关联标签（1.3.1/3.3.2）；apply 页 `lang="en"` 与中文内容不符（3.1.1，axe 盲区，读屏实听证实）
- 修复优先级与逐条建议见 `issues.md`

## 边界

不含修复实现；不含 7 页以外页面审计；不含真实会员数据。可访问性问题只报告不修改，符合订单【本单范围】。
