// node test/md.test.mjs: checks the converter on real agent output (Codex, Pi) and small cases.
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { selectedText, toHtml, toMarkdown } from "../mods/copy-as/md.js";

const sample = (name) => readFileSync(new URL(name, import.meta.url), "utf8").split("\n");

// Claude Code: box-drawn table with ├ between rows; a wrapped cell joins; chat noise drops.
const claude = toMarkdown([
  "⏺ Two models:",
  "",
  "  ┌───────┬────────┐",
  "  │ Model │ Note   │",
  "  ├───────┼────────┤",
  "  │ alpha │ fast   │",
  "  ├───────┼────────┤",
  "  │ beta  │ long   │",
  "  │       │ answer │",
  "  └───────┴────────┘",
  "",
  "✻ Cooked for 26s",
]);
assert.equal(claude.tables, 1);
assert.equal(claude.md, "Two models:\n\n| Model | Note |\n| --- | --- |\n| alpha | fast |\n| beta | long answer |");

// Codex: borderless table, columns from the ━ rule, rows split by ─ rules.
const codex = toMarkdown(sample("codex.txt"));
assert.equal(codex.tables, 1);
assert.ok(codex.md.startsWith("| 名称 | 颜色 | 价格 |\n| --- | --- | --- |\n| 苹果 | 成熟的苹果"));
assert.ok(codex.md.includes("| 香蕉 | 黄色 | 5元/斤 |\n| 葡萄 | 紫色 | 12元/斤 |"));
assert.ok(codex.md.includes("- 以上价格仅供参考。") && !codex.md.includes("Worked"));

// Pi: same boxes as Claude Code; lists indented by one space.
const pi = toMarkdown(sample("pi.txt"));
assert.equal(pi.tables, 1);
assert.ok(pi.md.includes("| 葡萄 | 紫色 | 这种水果") && pi.md.includes("\n- 苹果适合直接食用。"));

// OpenCode: the ┃ gutter is stripped first.
const oc = toMarkdown(["  ┃  ┌───┬───┐", "  ┃  │ a │ b │", "  ┃  ├───┼───┤", "  ┃  │ 1 │ 2 │", "  ┃  └───┴───┘", "  ┃", "  ┃  - item"]);
assert.equal(oc.md, "| a | b |\n| --- | --- |\n| 1 | 2 |\n\n- item");

// Flow diagrams (│ alone, ┌──┴──┐) are not tables.
const flow = toMarkdown(["      input", "        │", "      parse", "        │", "   ┌────┴────┐", "   │         │", "  left     right"]);
assert.equal(flow.tables, 0);
assert.ok(flow.md.includes("┌────┴────┐"));

// Selection: inclusive ends, wide cells take two columns, soft wraps join.
const row = (s, wrapped = false) => ({ wrapped, cells: [...s].map((ch) => ({ text: ch === " " ? "" : ch, wide: /[^\x00-\xff]/.test(ch) })) });
assert.equal(selectedText([row("hello world  "), row("表格 ok")], { row: 5, col: 6 }, { row: 6, col: 4 }), "world\n表格");
assert.equal(selectedText([row("ab", true), row("cd")], { row: 0, col: 0 }, { row: 1, col: 1 }), "abcd");

// HTML: escaped text, a real table without the --- row, lists and headings.
const html = toHtml("intro <x>\nline2\n\n| a | b\\|c |\n| --- | --- |\n| 1 | 2 |\n\n- one\n- two\n\n# T");
assert.ok(html.includes("<p>intro &lt;x&gt;<br>line2</p>"));
assert.ok(html.includes(">b|c</th>") && html.includes(">2</td></tr></table>") && !html.includes("---"));
assert.ok(html.includes("<ul><li>one</li><li>two</li></ul>") && html.includes("<h1>T</h1>"));

// Any selection, not only tables: paragraphs, numbered and bullet lists, headings, quotes.
const mixed = toMarkdown(["• 结论如下：", "", "  ### 4. 方案", "", "  第一段说明，", "  继续一行。", "", "  1. 第一步", "  2. 第二步", "  • 要点 A", "", "  > 引用一句"]);
assert.equal(mixed.md, "结论如下：\n\n### 4. 方案\n\n第一段说明，\n继续一行。\n\n1. 第一步\n2. 第二步\n- 要点 A\n\n> 引用一句");
const mh = toHtml(mixed.md);
assert.ok(mh.includes("<h3>4. 方案</h3>") && mh.includes("<p>第一段说明，<br>继续一行。</p>"));
assert.ok(mh.includes("<ol><li>第一步</li><li>第二步</li></ol>\n<ul><li>要点 A</li></ul>"));
assert.ok(mh.includes("<blockquote>引用一句</blockquote>"));

console.log("all tests passed");
