# mi-reader Help

mi-reader lets you read local Markdown files and copy a short reference to the passage you are reading, so you can pass it to an agent or a teammate.

## Copy a location

Select some text and the `Copy` and `Note` buttons appear. Click `Copy` to copy the location like this:

```text
docs/design.md:42 (§3.2 Retry policy) "Retry up to 3 times"
```

| Part | Meaning |
|---|---|
| `docs/design.md` | The path from the top folder of the Git repository. It works wherever the repository is cloned |
| `:42` | The line number in the Markdown source. Several lines look like `:42-45` |
| `§3.2 Retry policy` | The heading the passage belongs to |
| `"Retry up to…"` | The text you selected. It can be used to find the passage again even if the lines have moved |

People who don't have mi-reader can read it too, so you can paste it straight into a chat.

## Collect notes and send them together

1. As you read, select anything you want to change or ask about and click `Note`. Leave the note empty to keep just the location.
2. The number of notes is shown above the outline. Click it to open the list.
3. When you have finished reading, click `Copy all` next to it. The notes are copied in document order and the list is cleared.
4. Paste them to your agent.

- In the note box, `Enter` saves, `Shift+Enter` starts a new line, and `Esc` cancels.
- Click highlighted text or its number to edit or delete the note.
- Notes stay until you copy them, even if you close the tab. If you cleared the list by mistake, click `Undo` in the same tab.
- If the document changes and a note's location can't be found, the note is marked "Location lost".

## Use it with Claude Code

### Open documents by asking

With the mi-reader skill installed, you can:

- Say "show me the plan" or "open the design doc you just wrote" to open the document in Chrome.
- Paste a copied reference or your notes, and Claude finds the passage, reads it, and acts on it.

Put the skill in `~/.claude/skills/mi-reader`. If you were given a zip file, copy its `skill` folder there under that name.
If a running Claude Code session doesn't show the skill, run `/reload-skills`.

### Make Claude write paths as clickable links

If Claude writes only a file name in its answer, you can't click it, or it opens the wrong place. Save the text below as `~/.claude/rules/file-paths.md`
and Claude will write paths as links in every project. It takes effect in new sessions.

```markdown
# File paths

When an answer mentions a file or folder that exists, write it as a Markdown link.
Do not do this for paths inside code, commands, or file contents.

- Format: [label](path). Put a line number after the path as `:line`.
- Use `/` as the path separator.
- Use a path relative to the folder the terminal was started in, and an absolute path for anything outside it.
- Start relative paths with `./`. `README.md:42` is read as an address like `https:` and does not open.
- Do not wrap links in backticks.
- Example: I edited [links.rs:42](./src/links.rs:42)
```

### Open Markdown with Ctrl+click

In a terminal that supports links, hold `Ctrl` and click a path to open the file. What opens it depends on the terminal.

- **Terminals that use the Windows default app:** go to `Settings > Apps > Default apps` and set `.md` to Chrome to open files in mi-reader.
- **herdr-app:** write a mod that handles links to open `.md` in Chrome and code in your editor.
- **VS Code terminal:** files open in the VS Code editor.
- **If Windows asks you to get an app to open the link:** the link was written without `./`, as in `README.md:42`. The rule above prevents this.
- **If links can't be clicked:** set the environment variable `FORCE_HYPERLINK=1` and restart Claude Code. The terminal must support links.

### Open files with Enter in yazi

Add this to `yazi.toml`.

```toml
[opener]
browser = [
  { run = 'start "" chrome %s1', desc = "Chrome", for = "windows", orphan = true },
]

[open]
prepend_rules = [
  { url = "*.{md,markdown}", use = [ "browser", "edit", "reveal" ] },
]
```

## Open a file at a line

Add a line number to the end of a file's address to jump to that line. It is highlighted for two or three seconds. You can choose the color in Settings.

```text
file:///D:/repo/docs/design.md#L42
file:///D:/repo/docs/design.md#L42-L45
```

## The screen

- The files in the Git repository are on the left, and your notes and the outline are on the right. Fold a panel with the panel-shaped button at its top.
- The left panel shows all files at first. Click `Docs only` to keep only Markdown and HTML files. The table below shows how each kind of file opens.
- Drag the border between a panel and the document to resize the panel. Double-click the border to go back to the original width.
- In a narrow window the panels fold by themselves, leaving only a button in each top corner. In a very narrow window the buttons also hide while you scroll down, and come back when you scroll up a little. A panel you open there floats over the document, and folds again when you click the document or choose where to go.
- Hover over text cut off with an ellipsis (…) in a panel to see all of it.
- The theme, settings, and help buttons are next to the logo in the top left corner. They stay there when the explorer is folded. In a narrow window, open the explorer to see them.
- Click an image to enlarge it without leaving the page. For a mermaid diagram, hover over it and click the button in its top right corner. Click the enlarged picture to switch between its original size and fitting the window. Press `Esc` or click outside the picture to close it. An image with a link opens the link instead.
- When the document changes, the page updates by itself about a second later. It waits while text is selected or you are writing a note.
- Each click on the theme button switches between System, Light, and Dark. It follows the system at first.
- In Settings you can change the text size (80 to 200%), the side margins, the highlight color for the line you jump to, and the language. The text size is applied on top of the browser's zoom.
- Margins work by limiting how wide the document can be, so they grow on a wide screen and shrink first in a narrow window. `Min` fills the window. Margins don't apply to code files.
- The language is Korean at first if Chrome is in Korean, and English otherwise. Changing it reloads the page.
- The theme and settings are stored in Chrome on this computer. Removing the extension removes them too.

### How each kind of file opens

| File | When you click it |
|---|---|
| Markdown | Rendered in the same tab |
| Code and text | Shown in the same tab with line numbers. You can copy and add notes |
| HTML, images, PDF, XML (`.csproj` and so on) | Opened as they are in a new tab. You can't copy or add notes |
| Zip, exe, Office documents, `.csv`, `.xaml`, and so on | Dimmed and not clickable, because Chrome downloads them instead of displaying them |

Local text files you open directly in Chrome, without the explorer, look the same.

## When something goes wrong

| Problem | What to check |
|---|---|
| A Markdown file shows only its source | On `chrome://extensions`, open the details of mi-reader and turn on "Allow access to file URLs" |
| The page is drawn twice or looks wrong | Turn off other Markdown extensions |
| "The extension was updated" appears | Reload the page |
| A code file has no line numbers | Files over 1 MB are left in Chrome's plain view |
| A code file is downloaded when you click it | Because of the file types registered on this computer, Chrome doesn't treat it as text |
| A reference contains a long path starting with `D:/` | The document is outside a Git repository, or the folder couldn't be read |
| "Couldn't read the folder" appears | Chrome may have changed the format of its folder pages. Reading and copying still work |
