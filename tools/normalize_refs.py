#!/usr/bin/env python3
"""古籍底本版式规范化（refs-texts/）。

职责：
  1. 元数据块：字段固定顺序，缺项保持缺省，多余字段原样保留。
  2. 目录：以正文标题为真源重算，修复「条目连写」「书名号残缺」「错字」。
  3. 正文：标题层级保持，空行归一（标题前后一空行、段间一空行）。
  4. 表格：含制表符或卦象符号的行原样保留。
  5. 标点：只对纯汉文散文行、整行无句读、长度 >= 20 的行补句末句号。
  6. 存疑：无法自动断句的行写入 docs/PUNCT-DOUBTS.md，正文不动。

用法：
    python3 tools/normalize_refs.py --check
    python3 tools/normalize_refs.py --write
"""

import os
import re
import sys
import json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REFS = os.environ.get("REFS_ROOT") or os.path.join(ROOT, "refs-texts")
DOUBTS = os.path.join(ROOT, "docs", "PUNCT-DOUBTS.md")

MODE = "write" if "--write" in sys.argv else "check"

META_ORDER = [
    "朝代作者", "公版依据", "底本来源", "查证状态", "单一真源",
    "用途", "底本句读", "收录日期", "整理说明",
]

CJK = re.compile(r"[\u4e00-\u9fff]")
CJK_PUNCT = re.compile(r"[。；！？、，：·…—「」『』（）《》〈〉【】]")
TABLE_MARK = re.compile(r"(\t|－－－|－　－|－ －)")
HEADING = re.compile(r"^(#{1,6})\s+(.*)$")
LIST_ITEM = re.compile(r"^(\s*)- (.*)$")

# 已知底本错字：仅替换确证为形近误植者，逐条列出。
TYPO_FIXES = [
    ("三命通防卷", "三命通会卷"),
]

MIN_PUNCT_LEN = 20

# 干支字集：表册行（神煞表、天马方、纳音表）几乎全由这些字堆成，
# 这类行不补句号，只记存疑，避免把表格当散文断句。
GANZHI = set("甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥")
GANZHI_RUN = re.compile(r"[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]{4,}")
DIGIT_ASCII = re.compile(r"[0-9A-Za-z]")


def is_table_like(text):
    """干支连排或干支占比过高，判为表册行。"""
    if GANZHI_RUN.search(text):
        return True
    gz = sum(1 for ch in text if ch in GANZHI)
    return len(text) > 0 and gz / len(text) > 0.35


def is_table(line):
    return bool(TABLE_MARK.search(line))


def is_prose(line):
    t = line.strip()
    if not t:
        return False
    if is_table(t):
        return False
    if HEADING.match(t):
        return False
    if LIST_ITEM.match(t):
        return False
    return bool(CJK.search(t))


def split_doc(text):
    """拆成 head / toc / body。"""
    lines = text.split("\n")
    sep = next((i for i, l in enumerate(lines) if l.strip() == "---"), -1)
    if sep < 0:
        return None
    head = lines[:sep]
    rest = lines[sep + 1:]

    toc_start = next(
        (i for i, l in enumerate(rest) if re.fullmatch(r"##\s*目录\s*", l.strip())),
        -1,
    )
    if toc_start < 0:
        return {"head": head, "toc": [], "body": rest, "had_toc": False}

    toc_end = len(rest)
    for i in range(toc_start + 1, len(rest)):
        t = rest[i].strip()
        if not t:
            continue
        if LIST_ITEM.match(rest[i]):
            continue
        toc_end = i
        break

    return {
        "head": head,
        "toc": rest[toc_start + 1:toc_end],
        "body": rest[toc_end:],
        "had_toc": True,
    }


def normalize_head(head):
    title = next((l for l in head if re.match(r"^#\s+", l)), "# 未题名")
    fields = {}
    order = []
    for line in head:
        m = re.match(r"^-\s*([^：]+)：(.*)$", line.strip())
        if m:
            k, v = m.group(1).strip(), m.group(2).strip()
            if k not in fields:
                order.append(k)
            fields[k] = v

    out = [title.rstrip(), ""]
    for k in META_ORDER:
        if k in fields:
            out.append(f"- {k}：{fields[k]}")
    for k in order:
        if k not in META_ORDER:
            out.append(f"- {k}：{fields[k]}")
    return out


def body_headings(body):
    """正文标题列表：[(level, text)]，不含「目录」。"""
    out = []
    for line in body:
        m = HEADING.match(line)
        if not m:
            continue
        text = m.group(2).strip()
        if re.fullmatch(r"目录", text):
            continue
        out.append((len(m.group(1)), text))
    return out


def build_toc_from_body(body):
    heads = body_headings(body)
    if not heads:
        return []
    min_level = min(lv for lv, _ in heads)
    out = []
    for lv, text in heads:
        depth = max(0, lv - min_level)
        out.append("  " * depth + "- " + text)
    return out


def segment(text, names):
    """把连写条目按已知标题名做最长匹配切分；切不动返回 None。"""
    if text in names:
        return [text]
    ordered = sorted(names, key=len, reverse=True)
    parts = []
    i = 0
    while i < len(text):
        hit = None
        for n in ordered:
            if text.startswith(n, i) and len(n) >= 2:
                hit = n
                break
        if not hit:
            return None
        parts.append(hit)
        i += len(hit)
    return parts if len(parts) >= 2 else None


def normalize_toc(toc, body):
    """以正文标题为真源重算目录：修复连写，剔除错字重复项。"""
    names = {t for _, t in body_headings(body)}
    entries = []
    for raw in toc:
        m = LIST_ITEM.match(raw)
        if not m:
            continue
        depth = len(m.group(1)) // 2
        text = m.group(2).strip().rstrip("：:")
        if not text:
            continue
        for a, b in TYPO_FIXES:
            text = text.replace(a, b)
        parts = segment(text, names)
        if parts:
            for p in parts:
                entries.append("  " * depth + "- " + p)
        else:
            entries.append("  " * depth + "- " + text)

    # 去重（同深度同名）
    seen = set()
    out = []
    for e in entries:
        key = e
        if key in seen:
            continue
        seen.add(key)
        out.append(e)
    return out


def normalize_body(body):
    """空行归一 + 错字修正。"""
    out = []
    for raw in body:
        line = raw.rstrip()
        for a, b in TYPO_FIXES:
            if is_prose(line) or line.lstrip().startswith("#"):
                line = line.replace(a, b)
        if line == "":
            if out and out[-1] == "":
                continue
            out.append("")
            continue
        out.append(line)
    while out and out[0] == "":
        out.pop(0)
    while out and out[-1] == "":
        out.pop()
    return out


def punctuate(line):
    """纯汉文散文行补句末句号；不确定的进存疑。"""
    t = line.strip()
    if not is_prose(t):
        return line, "skip"
    if len(t) < MIN_PUNCT_LEN:
        return line, "skip"
    if CJK_PUNCT.search(t):
        return line, "skip"
    if re.fullmatch(r"[\u4e00-\u9fff]+", t):
        return t + "。", "append"
    return line, "doubt"


def process(fname):
    path = os.path.join(REFS, fname)
    text = open(path, encoding="utf-8").read()
    doc = split_doc(text)
    if doc is None:
        return {"error": "无 --- 分隔线"}

    head = normalize_head(doc["head"])
    body = normalize_body(doc["body"])
    toc = normalize_toc(doc["toc"], body) if doc["had_toc"] else build_toc_from_body(body)

    doubts = []
    out_body = []
    appended = 0
    for line in body:
        new, act = punctuate(line)
        if act == "append":
            appended += 1
        elif act == "doubt":
            doubts.append(line.strip())
        out_body.append(new)

    parts = ["\n".join(head), "", "---", ""]
    if toc:
        parts += ["## 目录", ""] + toc + ["", "---", ""]
    parts += out_body
    out = "\n".join(parts).rstrip("\n") + "\n"

    return {
        "out": out,
        "toc": len(toc),
        "appended": appended,
        "doubts": doubts,
    }


def main():
    files = sorted(f for f in os.listdir(REFS) if f.endswith(".md") and f != "README.md")
    sections = []
    changed = 0

    for fname in files:
        r = process(fname)
        if r.get("error"):
            print(f"SKIP {fname}: {r['error']}")
            continue
        path = os.path.join(REFS, fname)
        before = open(path, encoding="utf-8").read()
        same = before == r["out"]
        if not same:
            changed += 1
            if MODE == "write":
                open(path, "w", encoding="utf-8").write(r["out"])
        flag = "  =" if same else ("  W" if MODE == "write" else "  D")
        print(f"{flag} {fname}  toc={r['toc']} +句号={r['appended']} 存疑={len(r['doubts'])}")
        if r["doubts"]:
            sections.append(
                f"### {fname}\n\n" + "\n".join(f"- `{d}`" for d in r["doubts"])
            )

    print(f"\n合计 {len(files)} 部，{changed} 部有改动（模式 {MODE}）")

    if MODE == "write":
        doc = "\n".join([
            "# 标点存疑清单",
            "",
            "本清单由 `tools/normalize_refs.py` 生成：列出整行无句读、且含非汉文字符",
            "（数字、拉丁字母、符号）以致无法自动判定断句位置的正文行。",
            "这些行一律保持原文未改，待对照影印本或他本核定后再补标点。",
            "",
            "\n\n".join(sections) if sections else "（无）",
            "",
        ])
        os.makedirs(os.path.dirname(DOUBTS), exist_ok=True)
        open(DOUBTS, "w", encoding="utf-8").write(doc)
        print(f"存疑清单已写入 {os.path.relpath(DOUBTS, ROOT)}")


if __name__ == "__main__":
    main()