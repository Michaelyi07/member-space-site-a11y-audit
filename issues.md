# 问题清单 — 官网无障碍检查（WCAG 2.1 AA）

每条问题含：WCAG 2.1 成功标准（SC）编号、严重级别、位置、复现/证据、修复建议。
"证据来源"列：axe = axe-core 4.14.1 扫描（原始 JSON 见 `scans/`）；NVDA = 读屏走查（`walkthrough/nvda-walkthrough.md`）；人工 = `evidence/logs/manual_rows.txt` / `contrast_check.txt`。

统计：axe 违规规则实例 33 处（8 类规则 × 7 页分布见 `scans/*.axe.json`）；含人工检查与读屏走查共 13 条问题（1 critical / 8 serious / 3 moderate / 1 advisory）。

---

## I1 图片缺失替代文本 — critical — WCAG 2.1 SC 1.1.1（Non-text Content, A）

- 位置与数量：
  - `index.html`：hero 主图 `img/hero-illustration.svg`、页脚 2 个微信二维码图
  - `spaces.html`：4 张场地卡片图（space-open/desk/meeting/lab）
  - `resources.html`：3 张资源条目图（event-r1/r2/r3.svg）
  - `events.html`：3 张活动条目图（event-r1/r2/r3.svg）
  - `contact.html`：社交媒体 2 个二维码图
- 证据来源：axe `image-alt`（critical）；`scans/index.axe.json` 等 5 个文件的 violations 节点选择器逐条可查。
- 影响：读屏用户无法获知图片内容；axe 命令行确认方式：`node tools/scan_axe.mjs` 输出每页 violations 计数。
- 修复建议（可直接粘贴的建议 alt 串）：

```html
<!-- index.html hero -->
<img src="img/hero-illustration.svg" alt="汇联空间园区协作场景插画：会员企业在开放办公区交流对接">
<!-- index.html 页脚二维码（两个链接语义不同，需分别命名；装饰性重复图则用 alt="" 并加 aria-hidden） -->
<a href="contact.html"><img src="img/qr-wechat.svg" alt="汇联空间微信公众号二维码"></a>
<a href="contact.html"><img src="img/qr-wechat.svg" alt="汇联空间会员服务号二维码"></a>
<!-- spaces.html 四张场地图 -->
<img src="img/space-open.svg" alt="开放协作区：120 个开放工位的现场照片">
<img src="img/space-desk.svg" alt="独立办公室：带独立门禁与铭牌的封闭办公间">
<img src="img/space-meeting.svg" alt="会议室：配备视频会议与投屏设备的会议间">
<img src="img/space-lab.svg" alt="共享实验室：面向智能制造与材料类企业的实验区">
<!-- resources.html / events.html 条目图 -->
<img src="img/event-r1.svg" alt="产业资源对接沙龙现场照片">
<img src="img/event-r2.svg" alt="高校实验室与检测机构对接活动现场照片">
<img src="img/event-r3.svg" alt="投融资路演活动现场照片">
<!-- contact.html 社交媒体二维码 -->
<a href="index.html"><img src="img/qr-wechat.svg" alt="汇联空间微信公众号二维码"></a>
<a href="index.html"><img src="img/qr-wechat.svg" alt="汇联空间视频号二维码"></a>
```

## I2 图标链接无可辨识名称 — serious — WCAG 2.1 SC 2.4.4（Link Purpose (In Context), A）+ SC 4.1.2（Name, Role, Value, A）

- 位置：`index.html` 页脚 `.social` 2 个仅含图片的链接；`contact.html` 社交媒体区 2 个同类链接。
- 证据来源：axe `link-name`（serious），节点 `a[href$="contact.html"] > img` 等。
- 修复建议：给链接加 `aria-label`（如 `aria-label="微信公众号：汇联空间"`、`aria-label="视频号：汇联空间"`）；若二维码图已加 alt，链接名可由图 alt 派生，避免重复朗读。

## I3 文本对比度不足 — serious — WCAG 2.1 SC 1.4.3（Contrast (Minimum), AA）

- 位置（全部 7 页均有命中）：
  - 次要正文/元信息 `--muted #999999 on #ffffff`：实测 **2.85:1**（需 4.5:1）—— `.card p`、`.stat .desc`、`.row .meta`、`.hint`、`.skip-note`
  - 页脚说明 `#6d7a86 on #26323c`：实测 **2.98:1**
  - hero 副标题 `#e3eef5 on #5aa0c8/#3a7ca5`：实测 2.44 / 3.87:1（axe incomplete 项经人工复核确认 FAIL）
  - hero 主标题 `#ffffff on #5aa0c8`（大文本）：2.88:1（需 3:1，FAIL）
- 证据来源：axe `color-contrast`（serious）+ 人工复核 `evidence/logs/contrast_check.txt`（含全部配色对数值与判定）。
- 修复建议：`--muted` 由 `#999` 调至 `#767676`（4.54:1）或更深；页脚说明调至 `#9aa5b0`（对 #26323c 约 4.6:1）；hero 文字改用 `#ffffff` 并把渐变亮端压暗到 `#2c6183` 以下，或给文字加半透明深色衬底。

## I4 页面缺失语言声明 — serious — WCAG 2.1 SC 3.1.1（Language of Page, A）

- 位置：`resources.html` `<html>` 无 `lang` 属性。
- 证据来源：axe `html-has-lang`（serious）；`scans/resources.axe.json`。
- 修复建议：`<html lang="zh-CN">`。

## I5 页面语言声明与内容语言不一致 — serious — WCAG 2.1 SC 3.1.1（Language of Page, A）

- 位置：`apply.html` `<html lang="en">`，页面标题与正文均为中文。
- 证据来源：人工检查 `evidence/logs/manual_rows.txt` [R2]；NVDA 走查佐证——标签播报中出现 `LangChangeCommand('en')` 后接中文文本（英文语音模式读中文，发音错乱），见 `walkthrough/nvda-walkthrough.md` §4/W4。axe 默认规则只验证声明"存在且合法"，无法发现此类错误（这正是范围句中"页面语言声明"需人工确认的典型场景）。
- 修复建议：改为 `<html lang="zh-CN">`。

## I6 tabindex 正值破坏焦点顺序 — serious — WCAG 2.1 SC 2.4.3（Focus Order, A）

- 位置：`resources.html` 底部"返回首页"链接 `tabindex="1"`。
- 证据来源：axe `tabindex`（serious）；人工复核 `evidence/logs/manual_rows.txt` [R4]——首次 Tab 焦点先落到该链接，先于主导航。
- 修复建议：移除 `tabindex` 属性（DOM 顺序已在该链接的自然位置）。

## I7 标题层级跳跃 — moderate — WCAG 2.1 SC 1.3.1（Info and Relationships, A）

- 位置：`spaces.html` h1 → 卡片标题 h4；`events.html` / `resources.html` h1 → 区块标题 h3（无 h2）。
- 证据来源：axe `heading-order`（moderate，best-practice 规则族）；`scans/spaces.axe.json` 等。
- 影响：读屏用户按标题导航（NVDA 快捷键 H/2 级标题）时层级结构失真。
- 修复建议：卡片/区块标题统一改为 h2（`.card h4` → `h2`、`.rows h3` → `h2`），并同步调整 CSS 选择器。

## I8 下拉子菜单仅悬停可开，键盘不可达 — serious — WCAG 2.1 SC 2.1.1（Keyboard, A）

- 位置：全站顶部导航「资源对接」的子菜单（技术合作 / 投融资对接）。
- 证据来源：人工检查 `evidence/logs/manual_rows.txt` [R3]——`main.css` 中 `.main-nav .has-menu:hover .dropdown{display:block}` 仅 `:hover` 触发，无 `:focus-within`；键盘 Tab 到触发链接后子菜单 `display:none` 保持隐藏，两个子项不可聚焦（`scans/manual_checks.json` dropdownCheck 节同步佐证）。
- 修复建议：选择器改为 `.main-nav .has-menu:hover .dropdown, .main-nav .has-menu:focus-within .dropdown{display:block}`；触发链接补 `aria-expanded`、`aria-haspopup="true"`，容器加 `aria-label="资源对接子菜单"`。

## I9 表单错误提示未与读屏关联 — serious — WCAG 2.1 SC 3.3.1（Error Identification, A）+ SC 4.1.3（Status Messages, AA）

- 位置：`apply.html` `.error-msg`（err-company / err-phone / err-space-need）。
- 证据来源：NVDA 走查第一遍——提交后 5.6 秒内零播报（`walkthrough/nvda-walkthrough.md` §3）；DOM 佐证 `scans/manual_checks.json` formMarkup：无 `role="alert"`、无 `aria-live`、无 `aria-describedby` 关联。
- 影响：全盲用户提交后得不到任何失败反馈，无从恢复（本单 proposal 承诺的核心验证点）。
- 修复建议（可直接套用）：

```html
<input type="text" id="company" aria-describedby="err-company">
<div class="error-msg" id="err-company" role="alert"></div>
<!-- JS setError 时建议同时把焦点移回首个出错字段 -->
```

## I10 提交成功确认未播报 — moderate — WCAG 2.1 SC 4.1.3（Status Messages, AA）

- 位置：`apply.html` `.form-success`。
- 证据来源：NVDA 走查第二遍——成功提示显示后零播报（`walkthrough/nvda-walkthrough.md` §4）；DOM 佐证同上（无 `role="status"`/`aria-live`）。
- 修复建议：`<div class="form-success" id="form-success" role="status" tabindex="-1">`，并在 JS 中 `success.focus()` 移入确认节点。

## I11 两个表单字段无编程关联标签 — serious — WCAG 2.1 SC 1.3.1（Info and Relationships, A）+ SC 3.3.2（Labels or Instructions, A）+ SC 4.1.2（Name, Role, Value, A）

- 位置：`apply.html`「联系人」输入框与「补充说明」文本域（`<label>` 未设 `for`，控件无 `id`）。
- 证据来源：NVDA 走查——焦点进入时只播报 placeholder（"请输入联系人姓名" / "企业简介、资源需求等"），标签文字"联系人""补充说明"从未被读出（`walkthrough/nvda-walkthrough.md` §4）；axe `label` 规则因 placeholder 提供了可访问名称而未报（工具覆盖盲区，人工确认入账）。
- 修复建议：

```html
<label for="contact">联系人</label>
<input type="text" id="contact" name="contact" autocomplete="name">
<label for="note">补充说明</label>
<textarea id="note" name="note"></textarea>
```

## I12 数据表格表头单元格缺失 — moderate — WCAG 2.1 SC 1.3.1（Info and Relationships, A）

- 位置：`membership.html` 会员方案对比表：表头行 4 个单元格及首列均为 `<td>`（实测 `thCount=0, tdCount=24`），无 `scope`。
- 证据来源：人工检查 `evidence/logs/manual_rows.txt` [R1]（axe 默认运行集不含 `td-has-header` 实验规则，属工具覆盖盲区）。
- 修复建议：表头行改 `<th scope="col">`，首列改 `<th scope="row">`。

## I13 页面缺少 main 地标 — advisory（best-practice）— 关联 SC 1.3.1 / 2.4.1

- 位置：全部 7 页（axe `landmark-one-main` + `region`，moderate）。
- 说明：非 WCAG 硬性失败项（WCAG 2.1 A/AA 层面无对应硬性 SC），按 best-practice 建议：`<section class="hero">` 等主内容区包裹 `<main>`。
- 修复建议：每页正文区包一层 `<main>`（hero + 各 section），页脚保持 `<footer>`。

## 严重级别汇总

| 级别 | 条目 |
|---|---|
| critical | I1 |
| serious | I2, I3, I4, I5, I6, I8, I9, I11 |
| moderate | I7, I10, I12 |
| advisory | I13 |
