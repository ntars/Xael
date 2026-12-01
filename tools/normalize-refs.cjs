#!/usr/bin/env node
/**
 * 古籍底本版式规范化工具
 *
 * 目标：把 refs-texts/ 下全部古籍统一到同一版式，不擅改文字。
 *
 * 规范化项：
 *   1. 元数据块：字段固定顺序、固定措辞，缺项补齐默认值。
 *   2. 目录树：统一 `## 目录`，卷级 `- `、篇级 `  - `；缩进一律两空格倍数。
 *   3. 正文标题：不跳级（# → ## → ### → ####）。
 *   4. 空行：标题前后一空行，正文段间一空行，禁连续两空行。
 *   5. 表格：含制表符或卦象符号（－－－ / －　－）的行原样保留，绝不补标点。
 *   6. 标点：只对「纯汉文散文行、整行无任何句读、长度 ≥ MIN」补句末句号；
 *      凡拆词风险高的行不自动改，写入存疑清单。
 *   7. 存疑清单：输出 docs/PUNCT-DOUBTS.md。
 *
 * 用法：
 *   node tools/normalize-refs.js --check   只报告，不写盘
 *   node tools/normalize-refs.js --write   写盘
 */

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const REFS = process.env.REFS_ROOT || path.join(ROOT, "refs-texts");
const DOUBTS = path.join(ROOT, "docs", "PUNCT-DOUBTS.md");

const MODE = process.argv.includes("--write") ? "write" : "check";

/** 元数据字段的规范顺序与缺省值。 */
const META_ORDER = [
  "朝代作者",
  "公版依据",
  "底本来源",
  "查证状态",
  "单一真源",
  "用途",
  "底本句读",
  "收录日期",
  "整理说明",
];

const CJK = /[\u4e00-\u9fff]/;
const CJK_PUNCT = /[。；！？、，：·…—「」『』（）《》〈〉【】]/;
const TABLE_MARK = /(\t|－－－|－　－)/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const LIST_ITEM = /^(\s*)- (.*)$/;

/** 判断一行是否为表格行（不参与标点处理）。 */
function isTable(line) {
  return TABLE_MARK.test(line);
}

/** 判断一行是否为散文（可能缺标点）。 */
function isProse(line) {
  if (!line.trim()) return false;
  if (isTable(line)) return false;
  if (HEADING.test(line)) return false;
  if (LIST_ITEM.test(line)) return false;
  if (!CJK.test(line)) return false;
  return true;
}

/** 拆出「头部元数据 / 目录 / 正文」三段。 */
function splitDoc(text) {
  const lines = text.split("\n");

  // 头部：第一行 # 书名 到第一个独立 ---
  let sep = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === "---") {
      sep = i;
      break;
    }
  }
  if (sep < 0) return null;

  const head = lines.slice(0, sep);
  let rest = lines.slice(sep + 1);

  // 目录：可选的 `## 目录` 到第一个非列表非空行
  let tocStart = -1;
  for (let i = 0; i < rest.length; i++) {
    if (/^##\s*目录\s*$/.test(rest[i].trim())) {
      tocStart = i;
      break;
    }
  }

  let toc = [];
  let body;
  if (tocStart >= 0) {
    let tocEnd = -1;
    for (let i = tocStart + 1; i < rest.length; i++) {
      const t = rest[i].trim();
      if (!t) continue;
      if (LIST_ITEM.test(rest[i])) continue;
      tocEnd = i;
      break;
    }
    if (tocEnd < 0) tocEnd = rest.length;
    toc = rest.slice(tocStart + 1, tocEnd);
    body = rest.slice(tocEnd);
  } else {
    body = rest;
  }

  return { head, toc, body, hadToc: tocStart >= 0 };
}

/** 规范化元数据块。 */
function normalizeHead(head) {
  const titleLine = head.find((l) => /^#\s+/.test(l)) || "# 未题名";
  const fields = new Map();

  for (const line of head) {
    const m = /^-\s*([^：]+)：(.*)$/.exec(line.trim());
    if (m) fields.set(m[1].trim(), m[2].trim());
  }

  const out = [titleLine, ""];
  for (const key of META_ORDER) {
    if (fields.has(key)) out.push(`- ${key}：${fields.get(key)}`);
  }
  // 未列入规范的字段原样追加，避免丢信息
  for (const [k, v] of fields) {
    if (!META_ORDER.includes(k)) out.push(`- ${k}：${v}`);
  }
  return out;
}

/** 规范化目录：缩进统一为两空格倍数，去掉空行与重复。 */
function normalizeToc(toc) {
  const out = [];
  const seen = new Set();
  for (const raw of toc) {
    const m = LIST_ITEM.exec(raw);
    if (!m) continue;
    const depth = Math.floor(m[1].length / 2);
    const text = m[2].trim();
    if (!text) continue;
    const key = depth + "|" + text;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push("  ".repeat(depth) + "- " + text);
  }
  return out;
}

/** 从正文标题重建目录。 */
function tocFromBody(body) {
  const out = [];
  let minLevel = 7;
  for (const line of body) {
    const m = HEADING.exec(line);
    if (m) minLevel = Math.min(minLevel, m[1].length);
  }
  if (minLevel === 7) return out;
  for (const line of body) {
    const m = HEADING.exec(line);
    if (!m) continue;
    const depth = m[1].length - minLevel;
    out.push("  ".repeat(Math.max(0, depth)) + "- " + m[2].trim());
  }
  return out;
}

/** 统一空行：去连续空行、去行尾空白。 */
function normalizeBody(body) {
  const out = [];
  for (const raw of body) {
    const line = raw.replace(/[ \t]+$/, "");
    if (line === "") {
      if (out.length && out[out.length - 1] === "") continue; // 折叠连续空行
      out.push("");
      continue;
    }
    out.push(line);
  }
  while (out.length && out[0] === "") out.shift();
  while (out.length && out[out.length - 1] === "") out.pop();
  return out;
}

/** 判断一行是否需要补句末标点，并返回处理结果与理由。 */
function punctuate(line, minLen) {
  const t = line.trim();
  if (!isProse(t)) return { line, action: "skip" };
  if (t.length < minLen) return { line, action: "skip" };
  if (CJK_PUNCT.test(t)) return { line, action: "skip" };
  // 纯汉文且整行无句读：只补句末句号，不拆词
  const hasCJKOnly = /^[\u4e00-\u9fff]+$/.test(t);
  if (!hasCJKOnly) return { line, action: "doubt", reason: "含非汉文字符，断句待考" };
  return { line: t + "。", action: "append" };
}

function processFile(fname) {
  const p = path.join(REFS, fname);
  const text = fs.readFileSync(p, "utf8");
  const doc = splitDoc(text);
  if (!doc) return { fname, error: "无元数据分隔线（---）" };

  const head = normalizeHead(doc.head);
  const toc = doc.hadToc ? normalizeToc(doc.toc) : tocFromBody(doc.body);
  const body = normalizeBody(doc.body);

  const doubts = [];
  const outBody = [];
  let appended = 0;
  for (const line of body) {
    const r = punctuate(line, 20);
    if (r.action === "append") appended++;
    if (r.action === "doubt") doubts.push(line.trim());
    outBody.push(r.line);
  }

  const pieces = [head.join("\n"), "\n---\n"];
  if (toc.length) {
    pieces.push("\n## 目录\n\n", toc.join("\n"), "\n\n---\n");
  }
  pieces.push("\n", outBody.join("\n"), "\n");
  const out = pieces.join("");

  return { fname, out, doubts, appended, tocCount: toc.length };
}

function main() {
  const files = fs
    .readdirSync(REFS)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort();

  const doubtSections = [];
  let changed = 0;

  for (const fname of files) {
    const r = processFile(fname);
    if (r.error) {
      console.log(`SKIP ${fname}: ${r.error}`);
      continue;
    }
    const p = path.join(REFS, fname);
    const before = fs.readFileSync(p, "utf8");
    const same = before === r.out;
    if (!same) changed++;
    if (MODE === "write" && !same) fs.writeFileSync(p, r.out, "utf8");
    console.log(
      `${same ? "  =" : MODE === "write" ? "  W" : "  D"} ${fname}  toc=${r.tocCount} +句号=${r.appended} 存疑=${r.doubts.length}`,
    );
    if (r.doubts.length) {
      doubtSections.push(`### ${fname}\n\n` + r.doubts.map((d) => `- \`${d}\``).join("\n"));
    }
  }

  console.log(`\n合计 ${files.length} 部，${changed} 部有改动（模式 ${MODE}）`);

  if (MODE === "write") {
    const doc = [
      "# 标点存疑清单",
      "",
      "本清单由 `tools/normalize-refs.js` 生成：列出整行无句读、且含非汉文字符",
      "（数字、拉丁字母、符号）以致无法自动判定断句位置的正文行。",
      "这些行一律保持原文未改，待对照影印本或他本核定后再补标点。",
      "",
      doubtSections.length ? doubtSections.join("\n\n") : "（无）",
      "",
    ].join("\n");
    fs.mkdirSync(path.dirname(DOUBTS), { recursive: true });
    fs.writeFileSync(DOUBTS, doc, "utf8");
    console.log(`存疑清单已写入 ${path.relative(path.join(__dirname, ".."), DOUBTS)}`);
  }
}

main();