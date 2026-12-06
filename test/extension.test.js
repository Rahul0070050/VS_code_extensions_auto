const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

function createUri(fsPath) {
	const normalized = fsPath.replace(/\\/g, '/');
	const uriPath = normalized.startsWith('/') ? normalized : '/' + normalized;
	return {
		scheme: 'file',
		fsPath,
		path: uriPath,
		with(change) {
			const nextPath = change.path || uriPath;
			const isWin = /^\/[A-Za-z]:/.test(nextPath);
			const nextFsPath = isWin
				? nextPath.replace(/^\/([A-Za-z]:)/, '$1').replace(/\//g, '\\')
				: nextPath;
			return createUri(nextFsPath);
		},
		toString() {
			return 'file://' + uriPath;
		}
	};
}

function createVscodeHarness(initialOptions) {
	const opts = initialOptions || {};
	const files = new Map(Object.entries(opts.files || {}));
	const commands = new Map();
	const listeners = {
		onDidCreateFiles: [],
		onDidChangeConfiguration: []
	};
	const configValues = Object.assign(
		{
			enabled: true,
			defaultLanguage: '',
			promptOnStartup: true,
			customMappings: {},
			ignoreFilenames: [],
			autoRemoveIdeaFolder: false
		},
		opts.config || {}
	);
	const workspaceStateMap = new Map(Object.entries(opts.workspaceState || {}));
	const messages = { info: [], warn: [] };
	const openedDocs = [];
	const deletedPaths = [];
	let quickPickResult = opts.quickPickResult;
	let inputBoxResult = opts.inputBoxResult;
	let infoPromptResult = opts.infoPromptResult;

	const statusBarItem = {
		text: '',
		tooltip: '',
		command: '',
		shown: false,
		show() {
			this.shown = true;
		},
		dispose() { }
	};

	const WorkspaceEdit = function () {
		this.ops = [];
	};
	WorkspaceEdit.prototype.renameFile = function (oldUri, newUri, options) {
		this.ops.push({ oldUri, newUri, options });
	};

	const vscodeMock = {
		FileType: { File: 1, Directory: 2 },
		StatusBarAlignment: { Left: 1, Right: 2 },
		ConfigurationTarget: { Global: 1, Workspace: 2 },
		WorkspaceEdit,
		Uri: {
			file: createUri,
			joinPath(baseUri, ...segments) {
				const isWin = /^[A-Za-z]:/.test(baseUri.fsPath);
				const joined = isWin
					? path.win32.join(baseUri.fsPath, ...segments)
					: path.posix.join(baseUri.fsPath, ...segments);
				return createUri(joined);
			}
		},
		window: {
			activeTextEditor: null,
			createStatusBarItem() {
				return statusBarItem;
			},
			showInformationMessage(msg) {
				messages.info.push(msg);
				return Promise.resolve(infoPromptResult);
			},
			showWarningMessage(msg) {
				messages.warn.push(msg);
				return Promise.resolve(undefined);
			},
			showQuickPick(items) {
				if (typeof quickPickResult === 'function') {
					return Promise.resolve(quickPickResult(items));
				}
				return Promise.resolve(quickPickResult);
			},
			showInputBox() {
				return Promise.resolve(inputBoxResult);
			},
			showTextDocument(doc) {
				openedDocs.push(doc.uri.fsPath);
				return Promise.resolve({ document: doc });
			}
		},
		commands: {
			registerCommand(name, fn) {
				commands.set(name, fn);
				return { dispose() { } };
			}
		},
		workspace: {
			workspaceFolders: opts.workspaceFolders || [{ uri: createUri('C:\\repo') }],
			getConfiguration() {
				return {
					get(key, fallback) {
						return Object.prototype.hasOwnProperty.call(configValues, key)
							? configValues[key]
							: fallback;
					},
					update(key, val) {
						configValues[key] = val;
						return Promise.resolve();
					}
				};
			},
			onDidCreateFiles(fn) {
				listeners.onDidCreateFiles.push(fn);
				return { dispose() { } };
			},
			onDidChangeConfiguration(fn) {
				listeners.onDidChangeConfiguration.push(fn);
				return { dispose() { } };
			},
			fs: {
				stat(uri) {
					const entry = files.get(uri.fsPath);
					if (!entry) {
						return Promise.reject(new Error('ENOENT: ' + uri.fsPath));
					}
					return Promise.resolve(entry);
				},
				rename(oldUri, newUri) {
					const entry = files.get(oldUri.fsPath);
					if (!entry) {
						return Promise.reject(new Error('ENOENT'));
					}
					files.delete(oldUri.fsPath);
					files.set(newUri.fsPath, entry);
					return Promise.resolve();
				},
				delete(uri) {
					deletedPaths.push(uri.fsPath);
					files.delete(uri.fsPath);
					return Promise.resolve();
				}
			},
			applyEdit(edit) {
				for (const op of edit.ops) {
					const entry = files.get(op.oldUri.fsPath);
					if (!entry || files.has(op.newUri.fsPath)) {
						return Promise.resolve(false);
					}
					files.delete(op.oldUri.fsPath);
					files.set(op.newUri.fsPath, entry);
				}
				return Promise.resolve(true);
			},
			openTextDocument(uri) {
				return Promise.resolve({ uri });
			}
		}
	};

	const context = {
		subscriptions: [],
		workspaceState: {
			get(key) {
				return workspaceStateMap.get(key);
			},
			update(key, val) {
				workspaceStateMap.set(key, val);
				return Promise.resolve();
			}
		}
	};

	return {
		vscodeMock,
		context,
		files,
		commands,
		listeners,
		configValues,
		statusBarItem,
		messages,
		openedDocs,
		deletedPaths,
		setQuickPickResult(val) {
			quickPickResult = val;
		},
		setInputBoxResult(val) {
			inputBoxResult = val;
		}
	};
}

function loadExtensionWithMock(vscodeMock) {
	const extPath = require.resolve('../extension');
	delete require.cache[extPath];
	const originalLoad = Module._load;
	Module._load = function (request, parent, isMain) {
		if (request === 'vscode') {
			return vscodeMock;
		}
		return originalLoad.call(this, request, parent, isMain);
	};
	try {
		return require(extPath);
	} finally {
		Module._load = originalLoad;
	}
}

test('activate registers listeners immediately, renames Windows extensionless files, and skips directories/collisions', async () => {
	const harness = createVscodeHarness({
		workspaceState: { 'autofillExtensions.selectedLanguage': 'React-TS' },
		files: {
			'C:\\repo\\Button': { type: 1 },
			'C:\\repo\\components': { type: 2 },
			'C:\\repo\\Existing': { type: 1 },
			'C:\\repo\\Existing.tsx': { type: 1 },
			'C:\\repo\\Dockerfile': { type: 1 }
		}
	});

	const ext = loadExtensionWithMock(harness.vscodeMock);
	ext.activate(harness.context);

	assert.equal(harness.statusBarItem.shown, true);
	assert.equal(harness.statusBarItem.text, '$(file-code) AutoExt: .tsx');
	assert.equal(harness.listeners.onDidCreateFiles.length, 1);

	const onCreate = harness.listeners.onDidCreateFiles[0];
	await onCreate({
		files: [
			createUri('C:\\repo\\Button'),
			createUri('C:\\repo\\components'),
			createUri('C:\\repo\\Existing'),
			createUri('C:\\repo\\Dockerfile')
		]
	});

	assert.equal(harness.files.has('C:\\repo\\Button'), false);
	assert.equal(harness.files.has('C:\\repo\\Button.tsx'), true);
	assert.deepEqual(harness.openedDocs, ['C:\\repo\\Button.tsx']);

	// Directory and Dockerfile untouched
	assert.equal(harness.files.has('C:\\repo\\components'), true);
	assert.equal(harness.files.has('C:\\repo\\Dockerfile'), true);

	// Existing target file was not overwritten
	assert.equal(harness.files.has('C:\\repo\\Existing'), true);
	assert.equal(harness.messages.warn.length, 1);
});

test('toggle command pauses extension and prevents renaming until re-enabled', async () => {
	const harness = createVscodeHarness({
		workspaceState: { 'autofillExtensions.selectedLanguage': 'Python' },
		files: {
			'C:\\repo\\script': { type: 1 }
		}
	});

	const ext = loadExtensionWithMock(harness.vscodeMock);
	ext.activate(harness.context);

	await harness.commands.get('autofillExtensions.toggle')();
	assert.equal(harness.configValues.enabled, false);
	assert.equal(harness.statusBarItem.text, '$(circle-slash) AutoExt: Off');

	await harness.listeners.onDidCreateFiles[0]({
		files: [createUri('C:\\repo\\script')]
	});
	assert.equal(harness.files.has('C:\\repo\\script'), true);
	assert.equal(harness.files.has('C:\\repo\\script.py'), false);
});

test('selectLanguage supports custom extension input and updates status bar', async () => {
	const harness = createVscodeHarness({
		config: { promptOnStartup: false },
		quickPickResult: (items) => items.find((i) => i.kindType === 'custom'),
		inputBoxResult: 'svelte'
	});

	const ext = loadExtensionWithMock(harness.vscodeMock);
	ext.activate(harness.context);

	assert.equal(harness.statusBarItem.text, '$(file-code) AutoExt: Pick Language');

	await harness.commands.get('autofillExtensions.selectLanguage')();
	assert.equal(harness.statusBarItem.text, '$(file-code) AutoExt: .svelte');
});

test('autoRemoveIdeaFolder removes .idea from workspace folders only when enabled', async () => {
	const harnessDisabled = createVscodeHarness({
		config: { promptOnStartup: false, autoRemoveIdeaFolder: false },
		files: { 'C:\\repo\\.idea': { type: 2 } }
	});
	loadExtensionWithMock(harnessDisabled.vscodeMock).activate(harnessDisabled.context);
	await new Promise((r) => setTimeout(r, 10));
	assert.deepEqual(harnessDisabled.deletedPaths, []);

	const harnessEnabled = createVscodeHarness({
		config: { promptOnStartup: false, autoRemoveIdeaFolder: true },
		files: { 'C:\\repo\\.idea': { type: 2 } }
	});
	loadExtensionWithMock(harnessEnabled.vscodeMock).activate(harnessEnabled.context);
	await new Promise((r) => setTimeout(r, 10));
	assert.deepEqual(harnessEnabled.deletedPaths, ['C:\\repo\\.idea']);
});

test('startup prompt ignores Canceled errors cleanly', async () => {
	const harness = createVscodeHarness({
		config: { promptOnStartup: true }
	});
	const canceledErr = new Error('Canceled');
	canceledErr.name = 'Canceled';
	harness.vscodeMock.window.showInformationMessage = () => Promise.reject(canceledErr);

	const errors = [];
	const originalConsoleError = console.error;
	console.error = (...args) => errors.push(args);
	try {
		loadExtensionWithMock(harness.vscodeMock).activate(harness.context);
		await new Promise((r) => setTimeout(r, 10));
		assert.equal(errors.length, 0);
	} finally {
		console.error = originalConsoleError;
	}
});
