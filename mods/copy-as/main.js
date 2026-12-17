// Select text in a terminal: two icons (Copy as Markdown, Copy as HTML) pop up where the mouse
// was released. Markdown turns box-drawn and Codex tables into pipe tables (md.js); HTML puts a
// real table on the clipboard (pasteboard.jxa) with the Markdown as its plain-text fallback.
// Programs that take the mouse (Claude Code) need Shift-drag to select. Two roles: the
// zero-width layout block watches mouse releases; the popup (a window overlay, so the
// terminal keeps the keyboard and ⌘C) holds the icons.
// The watcher also takes two commands, copy-as.markdown and copy-as.html, that convert the
// clipboard in place: for selections Herdr can't see (Claude Code's own fullscreen select,
// which copies on release). A terminal menu or key runs them.
import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { appHome, checking, closeOverlay, exec, focused, nextCommand, notify, openOverlay, props, run, terminalRows, theme } from "herdr";
import { selectedText, toHtml, toMarkdown } from "./md.js";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function readSelection(terminal, sel) {
  const from = Math.min(sel.start.row, sel.end.row);
  const last = Math.max(sel.start.row, sel.end.row);
  const rows = [];
  for (let r = from; r <= last; r += 128) {
    const got = terminalRows(terminal, r, Math.min(128, last - r + 1));
    if (!got) throw new Error("Can't read this terminal");
    rows.push(...got.rows);
  }
  return selectedText(rows, sel.start, sel.end);
}

function markdown(terminal, sel) {
  const { md } = toMarkdown(readSelection(terminal, sel).split("\n"));
  if (!md) throw new Error("The selection is empty");
  return md;
}

// Rich editors paste the HTML (a real table); plain ones get the Markdown.
async function putHtml(md) {
  const html = `<meta charset="utf-8">${toHtml(md)}`;
  const r = await exec("osascript", ["-l", "JavaScript", `${appHome()}/mods/copy-as/pasteboard.jxa`, html, md]).catch((e) => ({ code: 1, stderr: String(e) }));
  if (r.code !== 0) throw new Error(r.stderr.trim() || "osascript failed");
}

const fail = (err) => notify({ title: "Copy failed", body: String(err?.message ?? err), level: "error" });
const copied = (what) => notify({ title: `Copied as ${what}`, level: "success", timeout: 1500 });

export default class CopyMd extends View {
  init(_props, cx) {
    this.popup = null; // watcher: { id, terminal, sel } of the open button
    if (props()?.overlay || checking()) return;
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "markdown" || c === "html") await this.convertClipboard(c, cx).catch(fail);
      }
    });
  }

  async convertClipboard(kind, cx) {
    const { md } = toMarkdown((cx.read_from_clipboard() ?? "").split("\n"));
    if (!md) throw new Error("The clipboard has no text");
    if (kind === "markdown") cx.write_to_clipboard(md); else await putHtml(md);
    copied(kind === "markdown" ? "Markdown" : "HTML");
  }

  // Watcher: after each release, show the button for a new selection, or drop a stale one.
  released(e) {
    const f = focused();
    const sel = f?.terminal ? f.selection : null;
    if (this.popup && (!sel || f.terminal !== this.popup.terminal || !same(sel, this.popup.sel))) {
      closeOverlay(this.popup.id);
      this.popup = null;
    }
    if (!sel || this.popup || (same(sel.start, sel.end))) return;
    const id = openOverlay({
      mod: "copy-as", kind: "window", key: "copy-as",
      at: { x: e.position.x + 6, y: e.position.y + 10 },
      props: { terminal: f.terminal, sel },
    });
    this.popup = { id, terminal: f.terminal, sel };
  }

  render(cx) {
    const p = props() ?? {};
    if (p.overlay) return this.button(p);
    // Selection cleared without a click (typing, output): drop the button.
    const f = focused();
    if (this.popup && !(f?.terminal === this.popup.terminal && same(f.selection, this.popup.sel))) {
      closeOverlay(this.popup.id);
      this.popup = null;
    }
    return div().id("copy-as-watch").size_full()
      .on_window_mouse_up("left", (e, cx) => this.released(e, cx));
  }

  button({ overlay, terminal, sel }) {
    const t = theme();
    const done = (what) => {
      copied(what);
      run("terminal.clear_selection", { terminal });
      closeOverlay(overlay);
    };
    const failed = (err) => {
      fail(err);
      closeOverlay(overlay);
    };
    const item = (id, icon, label, act) => h_flex().id(id).p(6).rounded(5).cursor_pointer()
      .tooltip(label).accessibility_label(label)
      .hover((s) => s.bg(t.hover))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => act(cx))
      .child(svg(`mods/copy-as/${icon}.svg`).size(16).flex_none());
    return h_flex().p(2).gap(2).items_center().text_color(t.foreground)
      .child(item("copy-markdown", "markdown", "Copy as Markdown", (cx) => {
        try { cx.write_to_clipboard(markdown(terminal, sel)); done("Markdown"); } catch (err) { failed(err); }
      }))
      .child(item("copy-html", "html", "Copy as HTML", (cx) => {
        let md;
        try { md = markdown(terminal, sel); } catch (err) { return failed(err); }
        cx.spawn(async () => putHtml(md).then(() => done("HTML"), failed));
      }));
  }
}
