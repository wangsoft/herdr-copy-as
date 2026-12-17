// Turns text selected in a terminal back into Markdown. Two table styles become pipe tables:
// Claude Code's box-drawn ones (┌─┬─┐ │ ├─┼─┤ └─┴─┘) and Codex's borderless ones (header,
// a ━━━ rule per column, rows split by ─── rules, columns found from the rules' positions).

const NOISE = [
  /^<hc [^>]*\/>$/,                        // herdr chat reactions
  /^✻ /,                                    // "✻ Cooked for 26s"
  /^(Ran|Read|Searched|Listed|Edited|Wrote|Updated|Fetched) \d+ /, // collapsed tool summaries
  /^\(ctrl\+o to expand\)$/,
  /^─* ?Worked for \d/,                     // Codex "Worked for 12s • 14:57"
];

// Terminal columns a character takes: East Asian wide and fullwidth ones take two.
const wide = (c) => /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6\u{1f300}-\u{1faff}\u{20000}-\u{3fffd}]/u.test(c);

// [start, end) column spans of the runs of `ch` in a rule line like "  ━━━━  ━━━━━".
function spans(line, ch) {
  const out = [];
  let col = 0;
  for (const c of line) {
    if (c === ch) {
      const last = out[out.length - 1];
      if (last && last[1] === col) last[1]++; else out.push([col, col + 1]);
    }
    col += wide(c) ? 2 : 1;
  }
  return out;
}

// Text of `line` in each span; null if text sits in a gap between spans (not a table row).
function slice(line, cols) {
  const cells = cols.map(() => "");
  let col = 0;
  for (const c of line) {
    const w = wide(c) ? 2 : 1;
    const k = cols.findIndex(([a, b]) => col >= a && col < b);
    if (k >= 0) cells[k] += c;
    else if (c.trim() && col >= cols[0][0]) return null;
    col += w;
  }
  return cells.map((x) => x.trim());
}

const HEAVY = /^\s*━+(\s+━+)*\s*$/;
const LIGHT = /^\s*─+(\s+─+)*\s*$/;

// Codex: lines[i] is the header and lines[i + 1] its ━ rule. Returns [rows, lines used].
function codexTable(lines, i) {
  const cols = spans(lines[i + 1], "━");
  const head = slice(lines[i], cols);
  if (cols.length < 2 || !head) return null;
  const grouped = lines.slice(i + 2).some((l) => LIGHT.test(l));
  const rows = [head];
  let cur = null;
  let j = i + 2;
  for (; j < lines.length && lines[j].trim(); j++) {
    if (LIGHT.test(lines[j])) { cur = null; continue; }
    const c = slice(lines[j], cols);
    if (!c) break;
    // Wrapped cells: CJK joins directly, other text with a space.
    if (cur && grouped) cur.forEach((v, k) => { cur[k] = !v || !c[k] || wide(v.at(-1)) || wide(c[k][0]) ? v + c[k] : `${v} ${c[k]}`; });
    else rows.push((cur = c));
  }
  return [rows, j - i];
}

function pipeTable(rows) {
  const esc = (v) => v.replace(/\|/g, "\\|");
  const line = (r) => `| ${r.map(esc).join(" | ")} |`;
  return [line(rows[0]), `| ${rows[0].map(() => "---").join(" | ")} |`, ...rows.slice(1).map(line)];
}

function cells(line) {
  const s = line.trim();
  return s.slice(1, s.endsWith("│") ? -1 : undefined).split("│").map((c) => c.trim());
}

function table(block) {
  const seps = block.filter((l) => /^[├┼]/.test(l.trim())).length;
  const rows = [];
  let cur = null;
  for (const l of block) {
    const t = l.trim();
    if (!t.startsWith("│")) { cur = null; continue; }
    const c = cells(t);
    // Rows split by ├ lines can wrap over several lines; join their pieces per column.
    if (cur && seps > 1) cur.forEach((v, i) => { cur[i] = [v, c[i] ?? ""].filter(Boolean).join(" "); });
    else rows.push((cur = c));
  }
  return rows.length ? pipeTable(rows) : [];
}

// A box block is a table only with a ┬/┼ rule and every │ line closed on both sides;
// flow diagrams (│ alone, ┌──┴──┐) stay as text.
const isBoxTable = (block) =>
  block.some((l) => /^[┌├][─┬┼]*[┬┼][─┬┼]*[┐┤]$/.test(l.trim())) &&
  block.every((l) => !l.trim().startsWith("│") || /^│.*│$/.test(l.trim()));

export function toMarkdown(lines) {
  // OpenCode draws a ┃ bar down the left of each message: drop that gutter first.
  const gutter = lines.filter((l) => l.trim()).every((l) => /^\s*┃/.test(l));
  if (gutter) lines = lines.map((l) => l.replace(/^\s*┃ ?/, ""));
  const out = [];
  let tables = 0;
  let i = 0;
  let skipRecap = false;
  while (i < lines.length) {
    const raw = lines[i];
    const t = raw.trim();
    if (/^[┌│├└]/.test(t)) {
      let j = i;
      while (j < lines.length && /^[┌│├└┼]/.test(lines[j].trim())) j++;
      const block = lines.slice(i, j);
      if (isBoxTable(block)) {
        out.push(...table(block));
        tables++;
        i = j;
        continue;
      }
    }
    const codex = i + 1 < lines.length && HEAVY.test(lines[i + 1]) && codexTable(lines, i);
    if (codex) {
      out.push(...pipeTable(codex[0]));
      tables++;
      i += codex[1];
      continue;
    }
    i++;
    if (t.startsWith("※ recap")) { skipRecap = true; continue; }
    if (skipRecap) { if (t === "") skipRecap = false; continue; }
    if (NOISE.some((re) => re.test(t))) continue;
    out.push(raw.replace(/^[⏺•] /, "").replace(/^ {2}/, "").replace(/^(\s*)• /, "$1- ")
      .replace(/^ {1,3}(?=- |\d+\. )/, "").replace(/\s+$/, "")); // Pi indents lists by one space
  }
  const md = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { md, tables };
}

// Rows as terminalRows() returns them → the selected text. Selection ends are inclusive;
// wide cells take two columns; soft-wrapped rows join without a newline.
export function selectedText(rows, start, end) {
  const [a, b] = start.row < end.row || (start.row === end.row && start.col <= end.col) ? [start, end] : [end, start];
  let out = "";
  rows.forEach((row, i) => {
    const r = a.row + i;
    if (r > b.row) return;
    let col = 0;
    let line = "";
    for (const c of row.cells) {
      const w = c.wide ? 2 : 1;
      if ((r > a.row || col + w > a.col) && (r < b.row || col <= b.col)) line += c.text || " ";
      col += w;
    }
    out += r === b.row ? line.trimEnd() : row.wrapped ? line : line.trimEnd() + "\n";
  });
  return out;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const TD = 'style="border:1px solid #999;padding:4px 8px"';

// The Markdown toMarkdown() makes → HTML: tables, lists, headings, quotes, paragraphs.
export function toHtml(md) {
  const out = [];
  const lines = md.split("\n");
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith("| ")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("| ")) rows.push(lines[i++]);
      const cells = (r) => r.slice(2, -2).split(/(?<!\\) \| /).map((c) => esc(c.replace(/\\\|/g, "|")));
      const body = rows.filter((r) => !/^\| (---( \| )?)+ \|$/.test(r)).map(cells);
      out.push(`<table style="border-collapse:collapse">` +
        `<tr>${body[0].map((c) => `<th ${TD}>${c}</th>`).join("")}</tr>` +
        body.slice(1).map((r) => `<tr>${r.map((c) => `<td ${TD}>${c}</td>`).join("")}</tr>`).join("") + "</table>");
      continue;
    }
    const list = l.match(/^(-|\d+\.) /);
    if (list) {
      const tag = list[1] === "-" ? "ul" : "ol";
      const items = [];
      const same = tag === "ul" ? /^- / : /^\d+\. /; // a bullet list after a numbered one starts a new list
      while (i < lines.length && same.test(lines[i])) items.push(lines[i++].replace(/^(-|\d+\.) /, ""));
      out.push(`<${tag}>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</${tag}>`);
      continue;
    }
    if (/^> ?/.test(l)) {
      const quote = [];
      while (i < lines.length && /^> ?/.test(lines[i])) quote.push(esc(lines[i++].replace(/^> ?/, "")));
      out.push(`<blockquote>${quote.join("<br>")}</blockquote>`);
      continue;
    }
    const h = l.match(/^(#{1,6}) (.*)/);
    if (h) { out.push(`<h${h[1].length}>${esc(h[2])}</h${h[1].length}>`); i++; continue; }
    if (!l.trim()) { i++; continue; }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(\| |- |\d+\. |#{1,6} |>)/.test(lines[i])) para.push(esc(lines[i++]));
    if (!para.length) para.push(esc(lines[i++]));
    out.push(`<p>${para.join("<br>")}</p>`);
  }
  return out.join("\n");
}
