# Change Log

All notable changes to the "ext" (`Autofill_extensions`) extension will be documented in this file.

## [1.1.0]

- Fixed Windows path bug (`uri.fsPath` / `uri.with` instead of raw `uri.path` with Node `fs`) and non-blocking activation.
- Replaced `WorkspaceEdit.renameFile` + `vscode.workspace.fs` for safe cross-platform renaming without closing unrelated editors or overwriting existing files.
- Added status bar indicator, searchable QuickPick (`Select Working Language`), custom extension input, and `Toggle Enable/Disable` command.
- Added workspace state persistence and VS Code settings (`enabled`, `defaultLanguage`, `promptOnStartup`, `customMappings`, `ignoreFilenames`, `autoRemoveIdeaFolder`).
- Added smart exclusions for `Dockerfile`, `Makefile`, `LICENSE`, dotfiles, and ignored folders (`.git`, `node_modules`, etc.).
- Fixed `.idea` cleanup to target open workspace folders safely via OS trash (opt-in setting + manual command).
- Added unit and lifecycle tests under `test/`.

## [1.0.0]

- Initial release
