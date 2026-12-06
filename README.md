<div align="center">
  <img src="public/icon.jpg" alt="Autofill Extensions" width="96" />
  <h1>Autofill Extensions</h1>
  <p><strong>Stop typing the same file extension over and over.</strong><br/>Create an extensionless file in VS Code, and Autofill Extensions appends your active language's extension automatically.</p>
</div>

---

## How It Works

1. Pick your working language once (for example, **React-TS** `.tsx` or **Python** `.py`) from the startup prompt, the status bar, or the Command Palette.
2. Create a new file in the Explorer without an extension — e.g. `Button` or `utils`.
3. It is automatically renamed to `Button.tsx` or `utils.py` and opened in the editor with full syntax highlighting ready to go.

---

## Features

- **Status Bar Control**: Shows your current mode in the bottom-right status bar (`AutoExt: .tsx`, `AutoExt: Pick Language`, or `AutoExt: Off`). Click it anytime to switch languages, add a custom extension, or pause.
- **16 Built-in Languages + Custom Extensions**: Switch between popular languages or add your own custom mappings in `settings.json` (or enter any one-off extension like `.svelte` or `.vue` from the picker).
- **Per-Workspace Memory**: Remembers your chosen language for each workspace so you don't have to re-select it every time you reopen the project.
- **Smart Safety Guards**:
  - Skips folders, dotfiles (`.env`, `.gitignore`), and files that already have an extension.
  - Ignores common extensionless files (`Dockerfile`, `Makefile`, `LICENSE`, `README`, `CHANGELOG`, `Gemfile`, `Procfile`, `Justfile`, etc.).
  - Ignores files created inside `.git`, `node_modules`, `.vscode`, `.idea`, and `__pycache__`.
  - Checks for existing files before renaming so nothing is ever overwritten.
  - Works reliably across Windows, macOS, Linux, and remote workspaces using VS Code's native `WorkspaceEdit` and `workspace.fs` APIs.
- **Optional `.idea` Cleanup**: Move JetBrains `.idea` folders inside open workspace roots to the OS trash manually via command or automatically on startup (disabled by default).

---

## Built-in Languages

| Language | Extension | Language | Extension |
| :--- | :--- | :--- | :--- |
| Python | `.py` | JSON | `.json` |
| JS | `.js` | YAML | `.yaml` |
| React-JS | `.jsx` | Markdown | `.md` |
| TS | `.ts` | Go | `.go` |
| React-TS | `.tsx` | Rust | `.rs` |
| HTML | `.html` | Java | `.java` |
| CSS | `.css` | C++ | `.cpp` |
| SCSS | `.scss` | C# | `.cs` |

> Need another language? Pick **Custom extension...** from the language menu or define permanent entries in `autofillExtensions.customMappings`.

---

## Commands

Open the Command Palette (`Ctrl+Shift+P` on Windows/Linux, `Cmd+Shift+P` on macOS):

| Command | ID | Description |
| :--- | :--- | :--- |
| **Autofill Extensions: Select Working Language** | `autofillExtensions.selectLanguage` | Open the searchable picker to choose a language, enter a custom extension, or pause. |
| **Autofill Extensions: Toggle Enable/Disable** | `autofillExtensions.toggle` | Quickly enable or pause extension autofill for the current workspace. |
| **Autofill Extensions: Remove .idea Folder** | `autofillExtensions.removeIdeaFolder` | Move `.idea` folders in open workspace roots to the OS trash. |

---

## Settings

| Setting | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `autofillExtensions.enabled` | `boolean` | `true` | Enable or disable automatic extension appending. |
| `autofillExtensions.defaultLanguage` | `string` | `""` | Default language name (e.g. `"Python"`, `"React-TS"`) or extension (e.g. `".svelte"`) used when no workspace language is saved. |
| `autofillExtensions.promptOnStartup` | `boolean` | `true` | Show the startup language prompt when no workspace or default language is configured. |
| `autofillExtensions.customMappings` | `object` | `{}` | Custom `{ "Language": ".ext" }` mappings added to the language picker (can also override built-ins). |
| `autofillExtensions.ignoreFilenames` | `string[]` | `[]` | Extra extensionless filenames (case-insensitive) to skip in addition to built-in ignores. |
| `autofillExtensions.autoRemoveIdeaFolder` | `boolean` | `false` | Automatically move `.idea` folders in open workspace roots to the OS trash on startup. |

### Example `settings.json`

```json
{
  "autofillExtensions.defaultLanguage": "React-TS",
  "autofillExtensions.promptOnStartup": false,
  "autofillExtensions.customMappings": {
    "Svelte": ".svelte",
    "Astro": ".astro",
    "Prisma": ".prisma"
  },
  "autofillExtensions.ignoreFilenames": [
    "Taskfile",
    "Earthfile"
  ]
}
```

---

## Development & Testing

Requirements: **Node.js 18+** (uses Node's built-in test runner; no build step required) and **VS Code `^1.60.0`**.

```bash
# Syntax check
npm run check

# Run unit & lifecycle tests
npm test
```

To debug the extension interactively in VS Code, open this folder and press **`F5`** (`Run Extension`).

---

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release notes.
