<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
  <img src="docs/images/logo-light.png" alt="mi-reader" width="300">
</picture>

**A Chrome reader for the docs you run into while working in the terminal**

Read local Markdown and HTML files comfortably in Chrome, without opening a code editor.

[한국어](README.md) · **English**

</div>

| Light theme | Dark theme |
|:---:|:---:|
| ![A design doc in the light theme, with the file list on the left and notes and an outline on the right](docs/images/en-light.png) | ![The same doc in the dark theme](docs/images/en-dark.png) |

## Why mi-reader?

When you work in the terminal, there is always something to read, especially when an agent like Claude Code writes design docs and reports for you.
Starting a code editor and opening its preview pane just to read one Markdown file is a chore. Reading it in the terminal means giving up tables and diagrams.

mi-reader is a lightweight reader for exactly that moment.

- **It just opens.** There is no server to start and nothing to convert. Open the file in Chrome and read.
- **It is easy on the eyes.** Tables, task lists, highlighted code, callouts, and Mermaid diagrams are all rendered.
- **The next file is one click away.** Your repository's files are on the left and the outline is on the right. Code files open too, with line numbers.
- **You can point at what you read.** Select a passage, add a note, copy it, and paste it to an agent or a teammate.

```text
docs/payment-retry.md:7 (§1. Retry policy) "Retry up to 3 times"
  → How about 5?
```

That says exactly which passage you mean, without pasting the whole paragraph. People who don't have mi-reader can read it too.

> [!NOTE]
> Your documents and notes never leave your computer. The one exception is images: if a document links to an `https://` image, Chrome loads it from the internet.

## Installation

mi-reader is built and tested with Chrome on Windows. You don't need Git or Node.

1. Download `mi-reader-<version>.zip` from the Assets of the [latest release](https://github.com/joonhwan/mi-reader/releases/latest) and extract it. Chrome keeps reading from this folder, so put it somewhere permanent, such as `D:\tools`. You don't need the `Source code` files.
2. Go to `chrome://extensions` in Chrome and turn on **Developer mode** in the top right corner.
3. Click **Load unpacked** and choose the `extension` folder inside the extracted `mi-reader` folder.
4. Open **Details** for mi-reader and turn on **Allow access to file URLs**.

> [!IMPORTANT]
> If you skip step 4, nothing changes when you open a file. Also turn off other Markdown extensions such as Markdown Reader. They try to render the same files, and the page ends up garbled.

Now drag a Markdown file into a Chrome window. If it looks like the screenshots above, you're all set.

### Open files from the terminal

Add this function to your PowerShell profile to open documents right from the terminal. Run `notepad $PROFILE` to edit the profile, and change the path to wherever you extracted the zip.

```powershell
function mread { & "D:\tools\mi-reader\skill\open.ps1" @args }
```

Open a new terminal, and then:

```powershell
mread docs/design.md       # open a document
mread docs/design.md 42    # jump to line 42
mread report.html          # Chrome shows HTML as it is
```

### Use it with Claude Code (optional)

Run this in the extracted `mi-reader` folder to link the skill.

```powershell
New-Item -ItemType Junction -Path "$HOME\.claude\skills\mi-reader" -Target "$PWD\skill"
```

Then you can ask Claude Code to "show me the plan" and the document opens in Chrome. Paste a copied location or your notes, and Claude finds the passage and reads it.

### Updating

Extract the new zip and replace the `mi-reader` folder **in the same place**, then click the reload button for mi-reader on `chrome://extensions`. Reload any documents you have open as well. If the folder moves, your notes and settings are lost.

## Usage

### Point at what you're reading

1. Select some text with the mouse.
2. Click one of the buttons that appear just below it.
   - **Copy** copies that one location right away.
   - **Note** lets you write a comment. You can add as many as you like.
3. When you've finished reading, click **Copy all** in the top right corner. All your notes are copied in document order, and the list is cleared.
4. Paste them to an agent or a teammate.

Notes stay until you copy them, even if you close the tab, so take your time. Paths are relative to the Git repository, so they still work for a teammate who cloned it somewhere else.

### Read code as well

![A code file with line numbers. Line 13, the target of the link, is highlighted in green](docs/images/en-code.png)

Click a code file in the list on the left to see it with line numbers. You can copy locations and add notes just as you do in documents. If the list gets too long, click **Docs only** to keep just the Markdown and HTML files.

| File | What happens when you click it |
|---|---|
| Markdown | Rendered for reading |
| Code and text | Shown read-only with line numbers. Files over 1 MB open in Chrome's plain view |
| HTML, images, PDF, XML | Opened as they are in a new tab, without copy or notes |
| Zip, Office documents, and so on | Dimmed, because Chrome can't display them |

### Enlarge pictures

Click an image to enlarge it without leaving the page. For a mermaid diagram, hover over it and click the button that appears. Click the enlarged picture again to see it at its original size, and press `Esc` to go back to where you were reading.

### Make it yours

- **Theme**: use the button in the top left corner to follow the system, or to stay light or dark.
- **Settings**: change the text size, the side margins, and the highlight color for the line you jump to.
- **Language**: choose Korean or English in Settings. At first mi-reader follows Chrome: Korean if Chrome is in Korean, English otherwise.
- **Panels**: drag the border to resize a panel, or click its button to fold it. Panels fold by themselves in a narrow window.

When a document changes, the page updates by itself about a second later. That makes it handy to keep open while an agent edits the file.

For more detail, click the **Help** button in the top left corner or read the [help document](extension/static/help.en.md). It also covers opening files with Ctrl+click in the terminal, and what to check when something goes wrong.

## Development

You need [just](https://github.com/casey/just), Node, and PowerShell 7 (`pwsh`). Run `just setup` once to install everything else.

```powershell
just setup    # first time only
just build    # build into extension/dist
just test     # run every test
```

After changing the code, run `just build` and click reload on `chrome://extensions` to see the result. Load `extension/dist` from the repository into Chrome for this.

| Command | What it does |
|---|---|
| `just build` | Builds the extension. Commit `dist` too, so that others don't have to build it |
| `just test` | Builds, then runs the unit tests, the tests in real Chromium, and the skill tests |
| `just test-unit`, `just test-e2e memos` | Runs only some of the tests |
| `just corpus D:/docs` | Checks line numbers against a folder of real documents |
| `just readme-images` | Regenerates the logo and screenshots on this page |
| `just version 0.2.0` | Bumps the version and builds |
| `just release` | Makes the zip to release once every test passes |

### Release a new version

1. Run `just version 0.2.0` to bump the version, then commit and push.
2. Run `just release`. It stops and tells you if there are uncommitted changes.
3. Upload the zip from `release/` to a GitHub release. It contains the extension, the skill, and installation instructions (in Korean).

   ```powershell
   gh release create v0.2.0 release/mi-reader-0.2.0.zip --target main --title "mi-reader 0.2.0" --generate-notes
   ```

### Further reading

- [Design document](docs/superpowers/specs/2026-12-26-mi-reader-design.md) (in Korean): what mi-reader does and why. Please update it when you change how something works.
- Source of the built-in help: [English](extension/static/help.en.md), [Korean](extension/static/help.md). When you edit one, please update the other.
