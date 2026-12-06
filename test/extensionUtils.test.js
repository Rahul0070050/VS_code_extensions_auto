const test = require('node:test');
const assert = require('node:assert/strict');
const {
	normalizeExtension,
	getLanguageEntries,
	resolveLanguage,
	shouldProcessFile
} = require('../src/extensionUtils');

test('normalizeExtension formats valid extensions and rejects invalid ones', () => {
	assert.equal(normalizeExtension('py'), '.py');
	assert.equal(normalizeExtension('.py'), '.py');
	assert.equal(normalizeExtension('  .tsx  '), '.tsx');
	assert.equal(normalizeExtension('svelte'), '.svelte');

	assert.equal(normalizeExtension(''), null);
	assert.equal(normalizeExtension('   '), null);
	assert.equal(normalizeExtension('.'), null);
	assert.equal(normalizeExtension('a/b'), null);
	assert.equal(normalizeExtension('a\\b'), null);
	assert.equal(normalizeExtension('py 2'), null);
	assert.equal(normalizeExtension(null), null);
});

test('getLanguageEntries merges custom mappings and overrides built-ins case-insensitively', () => {
	const entries = getLanguageEntries({
		Svelte: 'svelte',
		python: '.pyw',
		Invalid: 'bad ext'
	});

	const svelte = entries.find((e) => e.label === 'Svelte');
	assert.deepEqual(svelte, {
		label: 'Svelte',
		extension: '.svelte',
		description: 'Svelte (.svelte)',
		isCustom: true
	});

	const python = entries.find((e) => e.label.toLowerCase() === 'python');
	assert.equal(python.extension, '.pyw');
	assert.equal(python.isCustom, true);

	assert.equal(entries.find((e) => e.label === 'Invalid'), undefined);
});

test('resolveLanguage matches exact, case-insensitive, and direct extensions', () => {
	assert.deepEqual(resolveLanguage('React-TS', {}), {
		label: 'React-TS',
		extension: '.tsx'
	});
	assert.deepEqual(resolveLanguage('python', {}), {
		label: 'Python',
		extension: '.py'
	});
	assert.deepEqual(resolveLanguage('.vue', {}), {
		label: '.vue',
		extension: '.vue'
	});
	assert.deepEqual(resolveLanguage('Astro', { Astro: 'astro' }), {
		label: 'Astro',
		extension: '.astro'
	});
	assert.equal(resolveLanguage('', {}), null);
	assert.equal(resolveLanguage('UnknownLang', {}), null);
});

test('shouldProcessFile handles Windows/POSIX paths, dotfiles, extensions, and ignored files', () => {
	assert.equal(shouldProcessFile('C:\\Users\\dev\\project\\Button'), true);
	assert.equal(shouldProcessFile('/home/dev/project/handler'), true);

	assert.equal(shouldProcessFile('C:\\Users\\dev\\project\\Button.tsx'), false);
	assert.equal(shouldProcessFile('C:\\Users\\dev\\project\\.gitignore'), false);
	assert.equal(shouldProcessFile('C:\\Users\\dev\\project\\.env'), false);

	assert.equal(shouldProcessFile('/repo/Dockerfile'), false);
	assert.equal(shouldProcessFile('/repo/makefile'), false);
	assert.equal(shouldProcessFile('/repo/LICENSE'), false);
	assert.equal(shouldProcessFile('/repo/README'), false);

	assert.equal(shouldProcessFile('C:\\repo\\.git\\COMMIT_EDITMSG'), false);
	assert.equal(shouldProcessFile('C:\\repo\\node_modules\\pkg\\bin'), false);
	assert.equal(shouldProcessFile('C:\\repo\\.idea\\workspace'), false);

	assert.equal(
		shouldProcessFile('/repo/Taskfile', { ignoreFilenames: ['Taskfile'] }),
		false
	);
	assert.equal(shouldProcessFile(''), false);
});
