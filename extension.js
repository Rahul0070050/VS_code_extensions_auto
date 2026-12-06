const vscode = require('vscode');
const {
	getLanguageEntries,
	normalizeExtension,
	resolveLanguage,
	shouldProcessFile
} = require('./src/extensionUtils');

const CONFIG_SECTION = 'autofillExtensions';
const WORKSPACE_LANGUAGE_KEY = 'autofillExtensions.selectedLanguage';
const QUICK_PROMPT_LANGUAGES = ['Python', 'JS', 'React-JS', 'TS', 'React-TS', 'HTML'];

/**
 * Check whether an error represents a VS Code cancellation (e.g. prompt closed on shutdown).
 *
 * @param {unknown} err
 * @returns {boolean}
 */
function isCanceledError(err) {
	if (!err || typeof err !== 'object') {
		return false;
	}
	return err.name === 'Canceled' || err.message === 'Canceled';
}

/**
 * Check whether a URI exists in the workspace filesystem.
 *
 * @param {vscode.Uri} uri
 * @returns {Promise<boolean>}
 */
async function uriExists(uri) {
	try {
		await vscode.workspace.fs.stat(uri);
		return true;
	} catch (_err) {
		return false;
	}
}

/**
 * Move `.idea` directories inside open workspace folders to the trash.
 *
 * @param {{ silent?: boolean }} [options]
 * @returns {Promise<number>} Number of `.idea` folders removed.
 */
async function removeIdeaFolders(options) {
	const silent = Boolean(options && options.silent);
	const folders = vscode.workspace.workspaceFolders;
	if (!folders || folders.length === 0) {
		if (!silent) {
			vscode.window.showInformationMessage('Autofill Extensions: No workspace folder is open.');
		}
		return 0;
	}

	let removedCount = 0;
	for (const folder of folders) {
		const ideaUri = vscode.Uri.joinPath(folder.uri, '.idea');
		try {
			const stat = await vscode.workspace.fs.stat(ideaUri);
			if ((stat.type & vscode.FileType.Directory) !== 0) {
				await vscode.workspace.fs.delete(ideaUri, {
					recursive: true,
					useTrash: true
				});
				removedCount += 1;
			}
		} catch (_err) {
			// `.idea` does not exist in this workspace folder.
		}
	}

	if (!silent) {
		if (removedCount > 0) {
			vscode.window.showInformationMessage(
				`Autofill Extensions: Moved ${removedCount} .idea folder(s) to trash.`
			);
		} else {
			vscode.window.showInformationMessage('Autofill Extensions: No .idea folder found.');
		}
	}

	return removedCount;
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
	let isDisposed = false;
	context.subscriptions.push({
		dispose() {
			isDisposed = true;
		}
	});

	const statusBarItem = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Right,
		100
	);
	statusBarItem.command = 'autofillExtensions.selectLanguage';
	context.subscriptions.push(statusBarItem);

	function getConfig() {
		return vscode.workspace.getConfiguration(CONFIG_SECTION);
	}

	function getActiveLanguageState() {
		const config = getConfig();
		const enabled = config.get('enabled', true);
		const customMappings = config.get('customMappings', {});
		const savedLanguage = context.workspaceState.get(WORKSPACE_LANGUAGE_KEY);
		const defaultLanguage = config.get('defaultLanguage', '');

		const resolved =
			resolveLanguage(savedLanguage, customMappings) ||
			resolveLanguage(defaultLanguage, customMappings);

		return {
			enabled,
			customMappings,
			ignoreFilenames: config.get('ignoreFilenames', []),
			resolved
		};
	}

	function updateStatusBar() {
		const { enabled, resolved } = getActiveLanguageState();
		if (!enabled) {
			statusBarItem.text = '$(circle-slash) AutoExt: Off';
			statusBarItem.tooltip =
				'Autofill Extensions is paused. Click to select a language or re-enable.';
		} else if (resolved) {
			statusBarItem.text = `$(file-code) AutoExt: ${resolved.extension}`;
			statusBarItem.tooltip = `Autofill Extensions: ${resolved.label} (${resolved.extension}) — Click to change`;
		} else {
			statusBarItem.text = '$(file-code) AutoExt: Pick Language';
			statusBarItem.tooltip =
				'Autofill Extensions: No language selected — Click to choose one';
		}
		statusBarItem.show();
	}

	async function setEnabled(value) {
		const config = getConfig();
		const hasWorkspace =
			Array.isArray(vscode.workspace.workspaceFolders) &&
			vscode.workspace.workspaceFolders.length > 0;
		const target = hasWorkspace
			? vscode.ConfigurationTarget.Workspace
			: vscode.ConfigurationTarget.Global;
		await config.update('enabled', value, target);
		updateStatusBar();
	}

	async function setSelectedLanguage(languageValue) {
		await context.workspaceState.update(WORKSPACE_LANGUAGE_KEY, languageValue);
		const config = getConfig();
		if (!config.get('enabled', true)) {
			await setEnabled(true);
		} else {
			updateStatusBar();
		}
	}

	async function selectLanguage() {
		const { enabled, customMappings, resolved } = getActiveLanguageState();
		const entries = getLanguageEntries(customMappings);

		const items = entries.map((entry) => ({
			label: entry.label,
			description: entry.extension,
			detail:
				resolved && resolved.label === entry.label
					? 'Currently active'
					: entry.isCustom
						? 'Custom mapping'
						: undefined,
			kindType: 'language',
			extension: entry.extension
		}));

		items.push({
			label: '$(add) Custom extension...',
			description: 'Enter any extension (e.g. .svelte, .vue)',
			kindType: 'custom'
		});

		items.push({
			label: enabled ? '$(circle-slash) Pause Autofill' : '$(play) Enable Autofill',
			description: enabled
				? 'Stop appending extensions in this workspace'
				: 'Resume appending extensions',
			kindType: 'toggle'
		});

		const picked = await vscode.window.showQuickPick(items, {
			placeHolder: 'Select working language for new extensionless files'
		});

		if (!picked || isDisposed) {
			return;
		}

		if (picked.kindType === 'toggle') {
			await setEnabled(!enabled);
			return;
		}

		if (picked.kindType === 'custom') {
			const input = await vscode.window.showInputBox({
				prompt: 'Enter the file extension to append (e.g. .svelte or svelte)',
				placeHolder: '.svelte',
				validateInput: (value) => {
					return normalizeExtension(value)
						? null
						: 'Please enter a valid file extension without spaces or slashes.';
				}
			});
			if (isDisposed) {
				return;
			}
			const normalized = normalizeExtension(input);
			if (normalized) {
				await setSelectedLanguage(normalized);
			}
			return;
		}

		await setSelectedLanguage(picked.label);
	}

	async function toggleEnabled() {
		const { enabled } = getActiveLanguageState();
		await setEnabled(!enabled);
		vscode.window.showInformationMessage(
			`Autofill Extensions ${!enabled ? 'enabled' : 'paused'}.`
		);
	}

	async function promptLanguageOnStartup() {
		const config = getConfig();
		const { enabled, resolved } = getActiveLanguageState();
		if (!enabled || resolved || !config.get('promptOnStartup', true)) {
			return;
		}

		const actions = QUICK_PROMPT_LANGUAGES.concat(['More...', 'Pause']);
		let choice;
		try {
			choice = await vscode.window.showInformationMessage(
				'Autofill Extensions: Choose a working language for new extensionless files',
				...actions
			);
		} catch (err) {
			if (isCanceledError(err)) {
				return;
			}
			throw err;
		}

		if (!choice || isDisposed) {
			return;
		}
		if (choice === 'More...') {
			await selectLanguage();
			return;
		}
		if (choice === 'Pause') {
			await setEnabled(false);
			return;
		}
		await setSelectedLanguage(choice);
	}

	const selectCmd = vscode.commands.registerCommand(
		'autofillExtensions.selectLanguage',
		selectLanguage
	);
	const toggleCmd = vscode.commands.registerCommand(
		'autofillExtensions.toggle',
		toggleEnabled
	);
	const removeIdeaCmd = vscode.commands.registerCommand(
		'autofillExtensions.removeIdeaFolder',
		() => removeIdeaFolders({ silent: false })
	);

	const configListener = vscode.workspace.onDidChangeConfiguration((event) => {
		if (event.affectsConfiguration(CONFIG_SECTION)) {
			updateStatusBar();
		}
	});

	const createListener = vscode.workspace.onDidCreateFiles(async (event) => {
		const { enabled, ignoreFilenames, resolved } = getActiveLanguageState();
		if (!enabled || !resolved) {
			return;
		}

		for (const fileUri of event.files) {
			try {
				const targetPathCheck = fileUri.fsPath || fileUri.path;
				if (!shouldProcessFile(targetPathCheck, { ignoreFilenames })) {
					continue;
				}

				const stat = await vscode.workspace.fs.stat(fileUri);
				if ((stat.type & vscode.FileType.Directory) !== 0) {
					continue;
				}

				const targetUri = fileUri.with({ path: fileUri.path + resolved.extension });
				if (await uriExists(targetUri)) {
					vscode.window.showWarningMessage(
						`Autofill Extensions: Skipped rename because "${targetUri.fsPath || targetUri.path}" already exists.`
					);
					continue;
				}

				const edit = new vscode.WorkspaceEdit();
				edit.renameFile(fileUri, targetUri, { overwrite: false });
				let renamed = await vscode.workspace.applyEdit(edit);

				if (!renamed) {
					await vscode.workspace.fs.rename(fileUri, targetUri, { overwrite: false });
					renamed = true;
				}

				if (renamed) {
					const activeEditor = vscode.window.activeTextEditor;
					const alreadyFocused =
						activeEditor &&
						activeEditor.document.uri.toString() === targetUri.toString();
					if (!alreadyFocused) {
						const doc = await vscode.workspace.openTextDocument(targetUri);
						await vscode.window.showTextDocument(doc, { preview: false });
					}
				}
			} catch (err) {
				console.error('Autofill Extensions failed to process created file:', err);
			}
		}
	});

	context.subscriptions.push(
		selectCmd,
		toggleCmd,
		removeIdeaCmd,
		configListener,
		createListener
	);

	updateStatusBar();

	if (getConfig().get('autoRemoveIdeaFolder', false)) {
		removeIdeaFolders({ silent: true }).catch((err) => {
			console.error('Autofill Extensions failed to remove .idea folder:', err);
		});
	}

	promptLanguageOnStartup().catch((err) => {
		if (!isCanceledError(err)) {
			console.error('Autofill Extensions startup prompt failed:', err);
		}
	});
}

function deactivate() {}

module.exports = {
	activate,
	deactivate,
	removeIdeaFolders
};
