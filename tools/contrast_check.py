#!/usr/bin/env python3
# WCAG 2.1 AA 对比度人工复核（axe color-contrast 标记项与 incomplete 项的人工确认）
def lum(hexs):
    r, g, b = [int(hexs[i:i+2], 16)/255 for i in (0, 2, 4)]
    f = lambda c: c/12.92 if c <= 0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b)

def ratio(fg, bg):
    l1, l2 = sorted([lum(fg), lum(bg)], reverse=True)
    return (l1+0.05)/(l2+0.05)

pairs = [
    ("--muted #999999 on #ffffff (卡片正文 .card p / .desc / .meta / .hint)", "999999", "ffffff", "normal"),
    ("--footer-note #6d7a86 on #26323c (页脚 .footer-note)", "6d7a86", "26323c", "normal"),
    ("hero 副标题 #e3eef5 on 渐变亮端 #5aa0c8", "e3eef5", "5aa0c8", "normal"),
    ("hero 副标题 #e3eef5 on 渐变暗端 #3a7ca5 (axe incomplete: .hero .container > p:nth-child(2))", "e3eef5", "3a7ca5", "normal"),
    ("hero 主标题 #ffffff on 渐变亮端 #5aa0c8 (axe incomplete: .hero .container > h1)", "ffffff", "5aa0c8", "large"),
    ("按钮文字 #ffffff on --brand #3a7ca5 (header-cta/表单提交按钮)", "ffffff", "3a7ca5", "normal"),
    ("链接色 #3a7ca5 on #ffffff (正文链接)", "3a7ca5", "ffffff", "normal"),
    ("错误提示 #dd3333 on #ffffff (.error-msg)", "dd3333", "ffffff", "normal"),
]
print("=== WCAG 2.1 AA contrast re-check (manual confirmation of axe color-contrast & incomplete items) ===")
print(f"environment: Python {__import__('sys').version.split()[0]}, Windows 10 22H2")
print("threshold: normal text >= 4.5:1, large text (>=24px or >=18.66px bold) >= 3:1\n")
for name, fg, bg, size in pairs:
    r = ratio(fg, bg)
    need = 3.0 if size == "large" else 4.5
    verdict = "PASS" if r >= need else "FAIL"
    print(f"[{verdict}] {r:.2f}:1 (need {need}) — {name}")
