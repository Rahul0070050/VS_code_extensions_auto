# Autofill Extensions

Automatically append your active working language's file extension whenever you create a new extensionless file in VS Code.

## Features

- **Status Bar Indicator & Quick Switcher**: View the active extension (e.g. `AutoExt: .tsx`) in the bottom status bar and click it anytime to switch languages, enter a custom extension, or pause.
- **16+ Built-in Languages + Custom Extensions**: Supports Python (`.py`), JS (`.js`), React-JS (`.jsx`), TS (`.ts`), React-TS (`.tsx`), HTML (`.html`), CSS (`.css`), SCSS (`.scss`), JSON (`.json`), YAML (`.yaml`), Markdown (`.md`), Go (`.go`), Rust (`.rs`), Java (`.java`), C++ (`.cpp`), C# (`.cs`), plus any custom mapping or ad-hoc extension.
- **Smart Safety Guards**:
  - Skips folders, dotfiles (`.gitignore`, `.env`), files that already have an extension, and well-known extensionless files (`Dockerfile`, `Makefile`, `LICENSE`, `README`, etc.).
  - Skips files inside `.git`, `node_modules`, `.vscode`, `.idea`, and `__pycache__`.
  - Never overwrites an existing file if the target filename already exists.
  - Cross-platform (`vscode.workspace.fs` and `WorkspaceEdit`) across Windows, macOS, Linux, and remote workspaces.
- **Workspace Persistence**: Remembers your chosen language per workspace.
- **Safe `.idea` Folder Cleanup**: Optional setting or on-demand command to move workspace `.idea` folders to the OS trash.

## Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`):

- `Autofill Extensions: Select Working Language` (`autofillExtensions.selectLanguage`)
- `Autofill Extensions: Toggle Enable/Disable` (`autofillExtensions.toggle`)
- `Autofill Extensions: Remove .idea Folder` (`autofillExtensions.removeIdeaFolder`)

## Settings

- `autofillExtensions.enabled`: Enable or disable automatic extension appending (default: `true`).
- `autofillExtensions.defaultLanguage`: Default language name or extension used when no workspace language is saved (default: `""`).
- `autofillExtensions.promptOnStartup`: Prompt on startup when no workspace or default language is configured (default: `true`).
- `autofillExtensions.customMappings`: Object mapping custom language names to extensions, e.g. `{ "Svelte": ".svelte" }`.
- `autofillExtensions.ignoreFilenames`: Additional extensionless filenames to skip.
- `autofillExtensions.autoRemoveIdeaFolder`: Automatically move `.idea` folders in open workspace roots to the trash on startup (default: `false`).

## Development

```bash
npm run check
npm test
```
