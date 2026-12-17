# copy-as

Select any text in a Herdr terminal and two icons pop up just past where the
mouse was released: Copy as Markdown and Copy as HTML. Paragraphs, headings,
lists and quotes keep their structure, and tables that coding agents draw with
box characters or rules come back as real Markdown or HTML tables.

![copy-as](preview.png)

## What you see

- Nothing, until a selection is made: the mod lives in a block 0 px wide.
- After a mouse release with a new selection in the focused terminal: a small
  overlay window at the release point plus (6, 10) px. It holds two icon
  buttons in a row, 16 px icons with 6 px padding and 5 px rounded hover
  backgrounds in the theme's `hover` color, icons in `foreground`:
  - a Markdown mark (a rounded box with "M" and a down arrow), tooltip
    "Copy as Markdown";
  - `</>`, tooltip "Copy as HTML".
- Herdr draws the window's frame (background, border, rounded corners, shadow).
- After a click: a toast "Copied as Markdown" or "Copied as HTML" (success,
  1.5 s), or "Copy failed" with the reason (error).

## How it behaves

- Agent statuses don't matter; it works on any terminal with a selection.
- On every left mouse release in the window:
  - if a popup is open and the focused terminal's selection is gone or
    different, close it;
  - if the selection is new and not a single cell, open a popup for it.
- When live data changes and the open popup's selection is gone or different
  (typing, output, another terminal focused), close the popup.
- Clicking an icon copies, clears the terminal's selection and closes the
  popup.
- A press on an icon stops propagation, so the window doesn't start a drag.
- The popup doesn't take the keyboard, so ⌘C and typing still reach the
  terminal.
- Programs that take the mouse (Claude Code) need Shift-drag to select.
- Commands `copy-as.markdown` and `copy-as.html` (a key or a right-click menu
  item runs them) convert the clipboard's text in place, with the same toasts.
  They cover Claude Code's fullscreen mode, whose own plain-drag selection
  scrolls across screens and copies on release but is invisible to Herdr.

## Built from

- Layout: one block `{ "id": "copy-as", "type": "block", "size": { "px": 0 },
  "content": { "mod": "copy-as" } }` in any row or column.
- `mods/copy-as/main.js`, one view with two roles:
  - Watcher (no `props().overlay`): a `div().size_full()` with
    `on_window_mouse_up("left", …)`; reads `focused().terminal` and
    `focused().selection`; opens
    `openOverlay({ mod: "copy-as", kind: "window", key: "copy-as", at, props: { terminal, sel } })`;
    closes with `closeOverlay`.
  - Popup (`props().overlay` set): the two icons.
- Reading the selection: `terminalRows(terminal, from, count)` in chunks of 128
  rows, then `selectedText(rows, start, end)`: ends are inclusive, wide cells
  take two columns, soft-wrapped rows join without a newline.
- `mods/copy-as/md.js`:
  - `toMarkdown(lines)`: strips OpenCode's `┃` gutter when every non-empty line
    has it; turns box tables (a block of `┌│├└┼` lines with a `┬`/`┼` rule and
    every `│` line closed on both sides) into pipe tables, joining multi-line
    cells between `├` rules; turns Codex tables (header line followed by a
    `━` rule) into pipe tables, with columns from the `━` runs' positions and
    rows split by `─` rules, stopping at a blank line or at text in a gap;
    drops `<hc …/>`, `✻ …`, `※ recap` (to the next blank line), `Ran|Read|…
    N …`, `(ctrl+o to expand)`, `Worked for N`; strips a leading `⏺ `/`• `, two
    spaces of indent, and the one-space indent before Pi's list items; turns
    `• ` bullets into `- `.
  - `toHtml(md)`: pipe tables → `<table>` with inline 1 px `#999` borders and
    `4px 8px` padding (no `---` row); runs of `- ` lines → `<ul>` and of `1. `
    lines → `<ol>` (a change of kind starts a new list); `#` headings; `>`
    lines → `<blockquote>`; other lines → paragraphs with `<br>`; text
    HTML-escaped.
- Copy as Markdown: `cx.write_to_clipboard(md)`.
- Copy as HTML: `exec("osascript", ["-l", "JavaScript", "<appHome>/mods/copy-as/pasteboard.jxa", html, md])`;
  the script clears the general pasteboard and sets `NSPasteboardTypeHTML` to
  `<meta charset="utf-8">` + the HTML and `NSPasteboardTypeString` to the
  Markdown.
- Then `run("terminal.clear_selection", { terminal })`, `notify(...)`,
  `closeOverlay(overlay)`.
- Art: `markdown.svg`, `html.svg` (24×24, `currentColor` strokes).

## Watch out

- Claude Code takes the mouse: without Shift a drag makes no selection, and it
  scrolls the history instead.
- Codex tables have no vertical lines. Find columns from the `━` rule's runs,
  counting wide (CJK) characters as two columns, or Chinese cells shift.
- Flow diagrams use `│` and `┌──┴──┐` too. Requiring a `┬`/`┼` rule and closed
  `│` lines keeps them out of tables.
- `writeTextFile(path, text, null)` only creates new files; this mod writes no
  files at all.
- A popup that took the keyboard would break ⌘C in the terminal; use
  `kind: "window"`, not `"popup"`.
- The watcher's block must be in the layout (0 px is enough) for
  `on_window_mouse_up` to fire, and for `copy-as.<command>` to reach
  `nextCommand()` (only the watcher listens, not the popup or a check).
- In Claude Code fullscreen (`"tui": "fullscreen"`) Shift-drag selects one
  screen only: there is no scrollback on the alternate screen. Read the
  clipboard with `cx.read_from_clipboard()`; no program needed.

## Done when

- `herdr-app check ~/.config/herdr-app/mods/copy-as` passes and
  `herdr-app status` shows no errors.
- `node test/md.test.mjs` passes.
- With a box table copied to the clipboard, `herdr-app do copy-as.markdown`
  leaves `| … |` rows with a `| --- |` line on the clipboard.
- Shift-dragging over a Claude Code table and releasing shows the two icons
  next to the pointer; Copy as Markdown puts `| … |` rows with a `| --- |`
  line on the clipboard and the selection disappears.
- Copy as HTML, pasted into Notes or Mail, shows a bordered table.
- Clicking elsewhere in the terminal (clearing the selection) closes the icons.
