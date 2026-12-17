# copy-as

**English** | [中文](#中文说明)

A mod for [Herdr](https://herdr.dev). Select any text in a terminal (an
agent's answer, a list, a table, a log) and two small icons pop up where you
released the mouse: **Copy as Markdown** and **Copy as HTML**. Paragraphs,
headings, lists and quotes keep their structure, and tables that coding agents
draw on screen come back as real tables, so you can paste them into a doc or a
chat instead of taking a screenshot.

![copy-as](./preview.png)

The preview is an illustration of the popup, not a screen capture.

## What it does

- Watches mouse releases. When the focused terminal has a new selection, it
  shows two icons just past the release point. Hover for a label.
- **Copy as Markdown** copies whatever you selected as Markdown:
  - Paragraphs, headings (`###`), numbered and bullet lists, and `>` quotes
    keep their Markdown. Agents' `•` / `⏺` bullets become `- ` items, and the
    terminal's indentation is removed.
  - Agent tables become pipe tables:
    - Claude Code and Pi: box-drawn tables (`┌─┬─┐ │ ├─┼─┤ └─┴─┘`).
    - Codex: borderless tables (a header, a `━━━` rule under each column, `───`
      rules between rows). Columns are found from the rules' positions; Chinese
      and other wide characters count as two columns.
    - A cell that wraps over several lines is joined back into one.
- **Copy as HTML** puts the same content on the clipboard as formatted text:
  paragraphs, headings, lists, quotes and real tables, with the Markdown as the
  plain-text version. Rich editors (Mail, Notes, Word, Feishu, WeChat) paste
  the formatting; plain-text apps get the Markdown.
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

**Quick way:** in Herdr, paste this to your coding agent (Claude Code, Codex, …):

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/wangsoft/herdr-copy-as
```

Herdr's `AGENTS.md` tells the agent how to add a shared mod: read the recipe
and every file first, copy `mods/copy-as` without overwriting anything, and
run `herdr-app check`. This repo's `RECIPE.md` and the steps below tell it to
add the layout block. It works the same with
`herdr.dev/mods/wangsoft/herdr-copy-as` once the mod is listed there.

**By hand:**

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

### Selections Herdr can't see (Claude Code fullscreen)

With Claude Code's `"tui": "fullscreen"`, a plain drag is Claude Code's own
selection: it scrolls across screens and copies the text on release, but Herdr
never sees it. Shift-drag only covers one screen there. For long selections,
drag normally, then run one of the mod's commands, which convert the clipboard
in place:

- `copy-as.markdown`: the clipboard's text, as Markdown.
- `copy-as.html`: the same, as HTML with the Markdown as plain text.

Bind them to keys in `keys.json`, for example
`"global": { "ctrl-cmd-c": "copy-as.markdown" }`. Or add them to the terminal
right-click menu: `herdr-app do mod.clone '{"name":"menu","as":"my-menu"}'`, add
`["Copy as Markdown", "copy-as.markdown", {}]` and
`["Copy as HTML", "copy-as.html", {}]` to its `pane` items, and set
`"terminal_menu": "my-menu"` at your layout's root. Either way needs the
watcher block in the layout.

## Limits

- macOS only for **Copy as HTML**: it writes the clipboard with `osascript`
  (`pasteboard.jxa`). **Copy as Markdown** uses Herdr's own clipboard call.
- Inline code, bold and code-block fences come out as plain text: the text on
  screen carries no styling. Agents that show Markdown as written (Codex shows
  `###` and `>`) keep it; agents that draw headings as bold text (Claude Code)
  copy them as plain lines.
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
Claude Code, OpenCode, diagram, mixed-content, selection and HTML cases.

## License

MIT

---

## 中文说明

[English](#copy-as) | **中文**

在 Herdr 的终端里选中任意文字（agent 的回答、列表、表格、日志都可以），松开鼠标的位置会弹出两个小图标：
**复制为 Markdown** 和 **复制为 HTML**（鼠标停在图标上会显示英文提示）。段落、标题、列表、引用都会保留结构，
coding agent 在屏幕上画出来的表格会还原成真正的表格，粘贴到文档或聊天里，不用再截图。

**功能**

- **复制为 Markdown**：把选中的内容转成 Markdown。
  - 段落、`###` 标题、有序/无序列表、`>` 引用保持 Markdown 格式；agent 的 `•` / `⏺` 圆点变成 `- `，
    去掉终端里的缩进。
  - 表格还原成 Markdown 表格：Claude Code 和 Pi 的方框表格（`┌─┬─┐ │ ├─┼─┤`）、Codex 的无竖线表格
    （表头下面一段段 `━━━`，行之间 `───`）。中文按两个字符宽对齐列；一个单元格折成多行会合并回一行。
- **复制为 HTML**：同样的内容以带格式的文本放进剪贴板（段落、标题、列表、引用、带边框的表格），同时附带
  Markdown 作为纯文本。邮件、备忘录、Word、飞书、微信等会粘贴出格式；纯文本的地方得到 Markdown。
- 复制后自动取消选区、关闭图标；重新选择或取消选择也会关闭。
- 去掉对话里的杂项：Claude Code 的 `✻ Cooked for 26s`、`※ recap`、`Ran 1 shell command`，Codex 的
  `Worked for 12s`，Herdr 聊天的表情行（`<hc … />`）。
- 用 `│`、`┌──┴──┐` 画的流程图保持原样，不会被当成表格。
- 弹出的图标不抢键盘，打字和 ⌘C 照常给终端。

**安装**

**快捷方式：** 在 Herdr 里，把下面这句话发给你的 coding agent（Claude Code、Codex 等）：

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/wangsoft/herdr-copy-as
```

Herdr 的 `AGENTS.md` 写明了 agent 该怎么添加别人分享的 mod：先读 recipe 和所有文件，复制 `mods/copy-as`
（不覆盖已有的），再运行 `herdr-app check`；在布局里加那一行，是本仓库的 `RECIPE.md` 和下面的步骤告诉它的。等它出现在 herdr.dev 后，用
`herdr.dev/mods/wangsoft/herdr-copy-as` 也一样。

**手动安装：**

1. 把 `mods/copy-as` 复制到 `~/.config/herdr-app/mods/copy-as`（文件夹名不要改）。
2. 检查：`herdr-app check ~/.config/herdr-app/mods/copy-as`
3. 在你正在用的布局文件 `~/.config/herdr-app/layouts/<名字>.json` 里，任选一个 row 或 column 的
   `children` 加上这一行（不占位置）：

   ```json
   { "id": "copy-as", "type": "block", "size": { "px": 0 }, "content": { "mod": "copy-as" } }
   ```

   Herdr 自带的布局每次启动会被覆盖，先复制一份再改：
   `herdr-app do layout.clone '{"name":"main","as":"my-main"}'`
4. 确认没有出现 `layout.error`，`herdr-app status` 里没有错误。

**使用**

- 在终端里拖选文字，松开鼠标。
- Claude Code、Codex 这类会接管鼠标的程序，拖选时要按住 **Shift**，否则不会产生选区，也不会出现图标。
- Claude Code 开了 `"tui": "fullscreen"` 时，不按 Shift 直接拖是 Claude Code 自己的选区：能跨屏滚动，松手就复制到剪贴板，但 Herdr 看不到；按 Shift 只能选当前一屏。要选长内容就直接拖，然后运行 mod 的命令，把剪贴板原地转换：
  - `copy-as.markdown`：转成 Markdown。
  - `copy-as.html`：转成 HTML，纯文本部分是 Markdown。

  可以在 `keys.json` 里绑快捷键，例如 `"global": { "ctrl-cmd-c": "copy-as.markdown" }`；
  也可以加进终端右键菜单：`herdr-app do mod.clone '{"name":"menu","as":"my-menu"}'`，在它的 `pane` 菜单项里加上
  `["Copy as Markdown", "copy-as.markdown", {}]` 和 `["Copy as HTML", "copy-as.html", {}]`，再在布局根节点设置
  `"terminal_menu": "my-menu"`。两种方式都需要布局里有那个监听块。

**限制**

- 「复制为 HTML」只支持 macOS（用 `osascript` 写剪贴板）；「复制为 Markdown」用的是 Herdr 自己的剪贴板接口。
- 行内代码、粗体、代码块的围栏会变成普通文字，因为终端上的文字不带样式。Codex 会原样显示 `###`、`>`，
  所以能保留；Claude Code 把标题画成粗体，复制出来是普通一行。
- 其他样式画出来的表格会按普通文字复制。直接输出 Markdown 表格（`| a | b |`）的 agent 本来就能正确复制。
- 已在 Claude Code、Codex、Pi 的真实输出上验证；OpenCode 左边的 `┃` 会先去掉，但没有实测过 OpenCode 的表格。
