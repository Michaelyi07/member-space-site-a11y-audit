# 会员空间平台官网 · WCAG 2.1 AA 无障碍检查报告（S4-UAT-015）

检查日期：2026-12-04 · 检查对象：官网 7 个页面（虚构官网桩，见 §7 声明）· 检查人：自动化扫描 + 人工复核 + 读屏走查

## 1. 验收标准对照（逐条）

| 验收标准（订单原文） | 结论 | 对应交付物与验证方法 |
|---|---|---|
| 1. 7 个页面都有 axe 扫描结果 | ✅ 满足 | `scans/` 目录 7 个逐页 axe JSON（index/spaces/membership/resources/events/apply/contact），每个含 tool.version=axe-core 4.14.1、scanned_at 时间戳、violations/passes/incomplete/inapplicable 全量结果。复核命令：`node tools/verify_deliverable.mjs`（输出见 `evidence/logs/verify_output.txt`） |
| 2. 入会申请流程完成一次读屏走查并有记录 | ✅ 满足 | `walkthrough/nvda-walkthrough.md`：NVDA 2026.3.2 真实键盘走查两遍（错误态 + 成功态），逐步 transcript 带毫秒时间戳，原始播报全文 `evidence/logs/nvda_full.log`（474 条播报事件） |
| 3. 每个问题附 WCAG 条款编号 | ✅ 满足 | `issues.md` 13 条问题逐条附 SC 编号（1.1.1 / 1.3.1 / 1.4.3 / 2.1.1 / 2.4.3 / 2.4.4 / 3.1.1 / 3.3.1 / 3.3.2 / 4.1.2 / 4.1.3）+ 修复建议；alt 文本问题附可直接粘贴的建议 alt 串 |

## 2. 检查范围与方法

范围句要求逐项覆盖（8 个检查点 × 7 页）：

| 检查点 | 覆盖方式 |
|---|---|
| 图片替代文本 | axe `image-alt` + 人工确认（每条自动 flag 已逐条核对进清单） |
| 标题层级 | axe `heading-order` + 人工复核 |
| 链接文字是否有意义 | axe `link-name` + 人工浏览（"点击这里"×3 泛化链接文字问题并入 I2 说明） |
| 表单标签与错误提示 | axe `label`/`region` + 读屏走查（NVDA 实听）+ DOM 取证 |
| 对比度 | axe `color-contrast` + 人工数值复核（`evidence/logs/contrast_check.txt`，含 axe incomplete 项） |
| 键盘导航 | 人工 Tab 走查 + `tools/manual_rows.mjs` [R3]/[R4] 取证 |
| 焦点顺序 | `tools/manual_rows.mjs` [R4]（tabindex 正值实测）+ axe `tabindex` |
| 页面语言声明 | axe `html-has-lang`（存在性）+ 人工正确性复核（`manual_rows.mjs` [R2]，axe 覆盖盲区） |

工具与环境：axe-core 4.14.1（Node 22.23.4 + playwright-core 1.51 驱动系统 Chrome 158.0.8127.107）；NVDA 2026.3.2（eSpeak NG 1.52.0 普通话语音）；Windows 10 22H2。axe 运行规则集：wcag2a / wcag2aa / wcag21a / wcag21aa / best-practice。

## 3. 逐页扫描结果

| 页面 | violations | incomplete | passes | 主要违规规则 |
|---|---|---|---|---|
| index.html | 5 | 1 | 22 | image-alt, link-name, color-contrast, landmark/region |
| spaces.html | 5 | 0 | 22 | image-alt, heading-order, color-contrast |
| membership.html | 3 | 1 | 23 | color-contrast, landmark/region |
| resources.html | 7 | 0 | 20 | html-has-lang, tabindex, image-alt, heading-order, color-contrast |
| events.html | 5 | 0 | 22 | image-alt, heading-order, color-contrast |
| apply.html | 3 | 0 | 28 | color-contrast, landmark/region |
| contact.html | 5 | 0 | 22 | image-alt, link-name, color-contrast |
| **合计** | **33** | **2** | **159** | 8 类规则 |

## 4. 问题结论（13 条，详单见 issues.md）

- **critical（1 条）**：I1 图片缺失替代文本（15 张图 × 5 页，SC 1.1.1）——附可直接粘贴的 alt 串。
- **serious（8 条）**：I2 图标链接无名；I3 对比度不足（实测 2.44–2.98:1）；I4 resources 页缺 lang；**I5 apply 页 lang="en" 声明与中文内容不一致**（NVDA 实听英文语音模式读中文，axe 覆盖盲区）；I6 tabindex 正值破坏焦点顺序；I8 下拉菜单仅悬停可开（键盘不可达）；**I9 表单错误提示读屏零播报**；I11 两个字段无编程关联标签（读屏只读 placeholder，标签缺失）。
- **moderate（3 条）**：I7 标题层级跳跃；I10 成功确认未播报；I12 表格表头缺失。
- **advisory（1 条）**：I13 缺 main 地标。

## 5. 读屏走查核心发现（入会申请流程）

走查记录全文见 `walkthrough/nvda-walkthrough.md`。核心事实：

1. **标签先于输入**：有 label 关联的字段播报"标签 → 角色 → 状态"（如"企业名称 * 编辑框 空白"），顺序正确 ✅；
2. **无关联字段只读 placeholder**：「联系人」「补充说明」两字段标签文字从未被读出 ❌；
3. **错误态零播报**：故意缺必填提交后页面显示 3 条红色错误，NVDA 5.6 秒内零播报 ❌（盲用户无法得知失败与错因）；
4. **成功态零播报**：提交成功提示显示后同样零播报 ❌；
5. **正面记录**：组合框值变更即播报（"空间需求 * 组合框 开放工位 已折叠"）；日期选择器可纯键盘完成（表格播报"2026年12月20日星期日 3 行 7 列"）✅。

## 6. 修复建议优先级

1. **立即修**（阻断读屏用户完成任务）：I9、I10（role/aria-live/aria-describedby）、I11（label for 关联）、I8（下拉键盘可达）
2. **本迭代修**（WCAG A/AA 硬性失败）：I1、I2、I4、I5、I6、I3
3. **次优修**（结构与最佳实践）：I7、I12、I13

## 7. 被测对象与数据声明

- 订单【依赖】注明 S4-SITE（官网与入会申请）可先用接口桩或 mock：本单以静态站点桩自建被测官网（仓库 `site/` 目录，7 页纯 HTML/CSS/JS），审计对该桩真实执行（axe 真扫、NVDA 真听），验收方可按 README 复现全部取证。
- 全部内容为虚构（品牌"汇联空间"、电话 400-000-0000、邮箱 demo@example.com 均为演示数据）；不含真实个人信息或企业信息；未出现客户名称。
- 边界：不含修复实现；不含 7 页以外页面审计；不含真实会员数据。

## 8. 验证方法（验收可复跑）

```bash
# 0) 环境：Node >= 22，Chrome 已装；进入仓库根目录
# 1) 安装依赖
cd tools && npm install && cd ..
# 2) 复跑 axe 扫描（输出 7 个 JSON，计数与本报告 §3 一致）
node tools/scan_axe.mjs
# 3) 复跑人工检查行（表头/语言声明/下拉键盘可达性/焦点顺序）
node tools/manual_rows.mjs
# 4) 复跑对比度复核
python tools/contrast_check.py
# 5) 交付物完整性自检（7 份扫描 JSON + 走查记录 + 日志）
node tools/verify_deliverable.mjs
# 6) 读屏走查复跑：按 walkthrough/nvda-walkthrough.md §6
```

验证命令真实输出存档：`evidence/logs/`（scan 输出、manual_rows.txt、contrast_check.txt、verify_output.txt、nvda_full.log）。
