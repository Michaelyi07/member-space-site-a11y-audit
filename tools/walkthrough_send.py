#!/usr/bin/env python3
# NVDA 走查驱动 v2：OS 级真实键盘输入 + 每步前台窗口校验（防误打其他窗口）
import ctypes, ctypes.wintypes as wt, json, sys, time, datetime, os

user32 = ctypes.windll.user32
INPUT_KEYBOARD = 1
KEYEVENTF_KEYUP = 0x0002
KEYEVENTF_UNICODE = 0x0004
VK_MENU = 0x12

class KEYBDINPUT(ctypes.Structure):
    _fields_ = [("wVk", wt.WORD), ("wScan", wt.WORD), ("dwFlags", wt.DWORD),
                ("time", wt.DWORD), ("dwExtraInfo", ctypes.POINTER(ctypes.c_ulong))]

class INPUT(ctypes.Structure):
    class _U(ctypes.Union):
        _fields_ = [("ki", KEYBDINPUT)]
    _anonymous_ = ("u",)
    _fields_ = [("type", wt.DWORD), ("u", _U)]

VK = {"tab": 0x09, "shift": 0x10, "enter": 0x0D, "down": 0x28, "up": 0x26,
      "esc": 0x1B, "f6": 0x75, "menu": VK_MENU}

def send(vk, scan, flags):
    arr = (INPUT * 1)()
    arr[0].type = INPUT_KEYBOARD
    arr[0].ki.wVk = vk; arr[0].ki.wScan = scan; arr[0].ki.dwFlags = flags
    return user32.SendInput(1, arr, ctypes.sizeof(INPUT))

def key_tap(vk):
    send(vk, 0, 0); time.sleep(0.03); send(vk, 0, KEYEVENTF_KEYUP)

def type_unicode(text):
    for ch in text:
        code = ord(ch)
        send(0, code, KEYEVENTF_UNICODE)
        send(0, code, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP)
        time.sleep(0.02)

def window_title(hwnd):
    n = user32.GetWindowTextLengthW(hwnd)
    buf = ctypes.create_unicode_buffer(n + 2)
    user32.GetWindowTextW(hwnd, buf, n + 2)
    return buf.value

def find_windows(substr):
    res = []
    @ctypes.WINFUNCTYPE(ctypes.c_bool, wt.HWND, wt.LPARAM)
    def cb(hwnd, _):
        if user32.IsWindowVisible(hwnd) and substr in window_title(hwnd):
            res.append(hwnd)
        return True
    user32.EnumWindows(cb, 0)
    return res

def foreground_title():
    return window_title(user32.GetForegroundWindow())

def focus_window(substr, tries=3):
    """ALT 点按解锁前台锁后 SetForegroundWindow；每步前必须能通过前台校验"""
    for i in range(tries):
        key_tap(VK_MENU)  # 解除 SetForegroundWindow 前台锁的经典技巧
        hits = find_windows(substr)
        if hits:
            user32.SetForegroundWindow(hits[0])
            time.sleep(0.7)
            if substr in foreground_title():
                return True
        time.sleep(0.5)
    return False

def guarded_focus_or_die(substr):
    if substr not in foreground_title():
        if not focus_window(substr):
            raise RuntimeError(f"FOCUS GUARD: cannot focus '{substr}', foreground='{foreground_title()}' — ABORT, no keys sent")

LOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "walkthrough", "actions.jsonl")
def log(action, detail=""):
    rec = {"ts": datetime.datetime.now().isoformat(timespec="milliseconds"), "action": action, "detail": detail}
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3], action, detail)

def run_seq(title_substr, steps):
    guarded_focus_or_die(title_substr)
    for s in steps:
        if s.get("marker"):
            log("marker", s["marker"]); continue
        if s.get("pause"):
            time.sleep(s["pause"]); continue
        # 每个真实按键步骤前都校验前台
        guarded_focus_or_die(title_substr)
        if s.get("text"):
            type_unicode(s["text"]); log("type", s["text"])
        else:
            for name in s.get("keys", []):
                if name == "+tab":
                    send(VK["shift"], 0, 0); time.sleep(0.03); send(VK["tab"], 0, 0); time.sleep(0.03)
                    send(VK["tab"], 0, KEYEVENTF_KEYUP); time.sleep(0.03); send(VK["shift"], 0, KEYEVENTF_KEYUP)
                else:
                    key_tap(VK[name])
                log("key", name); time.sleep(s.get("gap", 0.55))

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "fg":
        print(foreground_title())
    elif cmd == "focus":
        ok = focus_window(sys.argv[2])
        log("focus_window", f"ok={ok} fg={foreground_title()}")
        print("focused:", ok, foreground_title())
    elif cmd == "key":
        guarded_focus_or_die(sys.argv[2])
        for name in sys.argv[3:]:
            key_tap(VK[name]); log("key", name); time.sleep(0.55)
    elif cmd == "seq":
        run_seq(sys.argv[2], json.load(open(sys.argv[3], encoding="utf-8")))
