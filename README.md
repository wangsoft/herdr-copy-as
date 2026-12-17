# copy-as

A mod for [Herdr](https://herdr.dev). Select text in a terminal and two small
icons pop up where you released the mouse: **Copy as Markdown** and **Copy as
HTML**. Tables that coding agents draw on screen come back as real tables, so
you can paste them into a doc or a chat instead of taking a screenshot.

![copy-as](./preview.png)

The preview is an illustration of the popup, not a screen capture.

## What it does

- Watches mouse releases. When the focused terminal has a new selection, it
  shows two icons just past the release point. Hover for a label.
- **Copy as Markdown** copies the selection as Markdown. Agent tables become
  pipe tables:
  - Claude Code and Pi: box-drawn tables (`┌─┬─┐ │ ├─┼─┤ └─┴─┘`).
  - Codex: borderless tables (a header, a `━━━` rule under each column, `───`
    rules between rows). Columns are found from the rules' positions; Chinese
    and other wide characters count as two columns.
  - A cell that wraps over several lines is joined back into one.
- **Copy as HTML** puts a real HTML table on the clipboard, with the Markdown as
  the plain-text version. Rich editors (Mail, Notes, Word, Feishu, WeChat)
  paste the table; plain-text apps get the Markdown.
- After copying it clears the selection and closes the popup. Selecting
  something else, or clearing the selection, closes it too.
- Leaves out chat noise: Claude Code's `✻ Cooked for 26s`, `※ recap` and
  collapsed `Ran 1 shell command` lines, Codex's `Worked for 12s` line, and
  Herdr chat reaction lines (`<hc … />`).
- Flow diagrams drawn with `│` and `┌──┴──┐` stay as text; only box blocks with
  column dividers (`┬` or `┼`) count as tables.
- The popup is an overlay window, which doesn't take the keyboard, so typing
  and ⌘C still go to the terminal.

## Install

1. Copy `mods/copy-as` to `~/.config/herdr-app/mods/copy-as`. Keep the folder
   name: the mod opens its popup by that name.
2. Check it:

   ```sh
   herdr-app check ~/.config/herdr-app/mods/copy-as
   ```

3. Add this block to the `children` of any row or column in the layout you use,
   `~/.config/herdr-app/layouts/<name>.json`. It takes no space:

   ```json
   { "id": "copy-as", "type": "block", "size": { "px": 0 }, "content": { "mod": "copy-as" } }
   ```

   Herdr's own layouts are replaced on every start. To use one of them, clone
   it first and edit the clone:

   ```sh
   herdr-app do layout.clone '{"name":"main","as":"my-main"}'
   ```

4. Make sure the layout loads: no `layout.error` appears, and
   `herdr-app status` lists no errors.

To remove it, delete the block and the folder.

## Use

- Drag over text in a terminal and release.
- In programs that take the mouse, such as Claude Code, hold **Shift** while
  dragging. Without Shift, Herdr makes no selection there, so no icons appear.

## Limits

- macOS only for **Copy as HTML**: it writes the clipboard with `osascript`
  (`pasteboard.jxa`). **Copy as Markdown** uses Herdr's own clipboard call.
- Inline code and bold come out as plain text: the text on screen carries no
  styling.
- Tables in other styles copy as plain text, not as a table. Agents that print
  Markdown pipe tables as they are already copy correctly.
- Verified on real output from Claude Code, Codex and Pi. The OpenCode `┃`
  gutter is handled from what its screen shows, but an OpenCode table was not
  tested.
- Pressing the same selection's icons again after copying needs a new
  selection, since copying clears it.

## Tests

```sh
node test/md.test.mjs
```

The tests check the converter on real Codex and Pi output and on small
Claude Code, OpenCode, diagram, selection and HTML cases.

## License

MIT
