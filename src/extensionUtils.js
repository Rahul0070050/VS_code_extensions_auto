const BUILTIN_LANGUAGES = [
	{ label: 'Python', extension: '.py', description: 'Python (.py)' },
	{ label: 'JS', extension: '.js', description: 'JavaScript (.js)' },
	{ label: 'React-JS', extension: '.jsx', description: 'React JSX (.jsx)' },
	{ label: 'TS', extension: '.ts', description: 'TypeScript (.ts)' },
	{ label: 'React-TS', extension: '.tsx', description: 'React TSX (.tsx)' },
	{ label: 'HTML', extension: '.html', description: 'HTML (.html)' },
	{ label: 'CSS', extension: '.css', description: 'CSS (.css)' },
	{ label: 'SCSS', extension: '.scss', description: 'SCSS (.scss)' },
	{ label: 'JSON', extension: '.json', description: 'JSON (.json)' },
	{ label: 'YAML', extension: '.yaml', description: 'YAML (.yaml)' },
	{ label: 'Markdown', extension: '.md', description: 'Markdown (.md)' },
	{ label: 'Go', extension: '.go', description: 'Go (.go)' },
	{ label: 'Rust', extension: '.rs', description: 'Rust (.rs)' },
	{ label: 'Java', extension: '.java', description: 'Java (.java)' },
	{ label: 'C++', extension: '.cpp', description: 'C++ (.cpp)' },
	{ label: 'C#', extension: '.cs', description: 'C# (.cs)' }
];

const DEFAULT_IGNORED_FILENAMES = [
	'Dockerfile',
	'Makefile',
	'GNUmakefile',
	'Rakefile',
	'Gemfile',
	'Procfile',
	'Vagrantfile',
	'Jenkinsfile',
	'Brewfile',
	'Caddyfile',
	'Justfile',
	'LICENSE',
	'LICENCE',
	'README',
	'CHANGELOG',
	'AUTHORS',
	'CONTRIBUTORS',
	'CODEOWNERS',
	'NOTICE',
	'COPYING',
	'PATENTS'
];

const DEFAULT_IGNORED_SEGMENTS = [
	'.git',
	'node_modules',
	'.vscode',
	'.idea',
	'__pycache__'
];

/**
 * Normalize a file extension string so it starts with a single leading dot.
 * Returns null if the value is empty or contains invalid characters.
 *
 * @param {unknown} ext
 * @returns {string | null}
 */
function normalizeExtension(ext) {
	if (typeof ext !== 'string') {
		return null;
	}
	const trimmed = ext.trim();
	if (!trimmed || trimmed === '.' || /[/\\\s]/.test(trimmed)) {
		return null;
	}
	return trimmed.startsWith('.') ? trimmed : '.' + trimmed;
}

/**
 * Merge built-in language definitions with user-defined custom mappings.
 *
 * @param {Record<string, string> | undefined | null} customMappings
 * @returns {Array<{ label: string, extension: string, description: string, isCustom: boolean }>}
 */
function getLanguageEntries(customMappings) {
	const entries = BUILTIN_LANGUAGES.map((item) => ({
		label: item.label,
		extension: item.extension,
		description: item.description,
		isCustom: false
	}));

	if (!customMappings || typeof customMappings !== 'object' || Array.isArray(customMappings)) {
		return entries;
	}

	for (const [rawName, rawExt] of Object.entries(customMappings)) {
		const name = typeof rawName === 'string' ? rawName.trim() : '';
		const ext = normalizeExtension(rawExt);
		if (!name || !ext) {
			continue;
		}
		const existingIndex = entries.findIndex(
			(item) => item.label.toLowerCase() === name.toLowerCase()
		);
		const entry = {
			label: name,
			extension: ext,
			description: `${name} (${ext})`,
			isCustom: true
		};
		if (existingIndex >= 0) {
			entries[existingIndex] = entry;
		} else {
			entries.push(entry);
		}
	}

	return entries;
}

/**
 * Resolve a language name to its normalized file extension.
 *
 * @param {string | null | undefined} language
 * @param {Record<string, string> | undefined | null} customMappings
 * @returns {{ label: string, extension: string } | null}
 */
function resolveLanguage(language, customMappings) {
	if (typeof language !== 'string' || !language.trim()) {
		return null;
	}
	const query = language.trim();
	const entries = getLanguageEntries(customMappings);

	const exactMatch = entries.find((item) => item.label === query);
	if (exactMatch) {
		return { label: exactMatch.label, extension: exactMatch.extension };
	}

	const lowerQuery = query.toLowerCase();
	const caseInsensitiveMatch = entries.find(
		(item) => item.label.toLowerCase() === lowerQuery
	);
	if (caseInsensitiveMatch) {
		return {
			label: caseInsensitiveMatch.label,
			extension: caseInsensitiveMatch.extension
		};
	}

	if (query.startsWith('.')) {
		const normalized = normalizeExtension(query);
		if (normalized) {
			return { label: normalized, extension: normalized };
		}
	}

	return null;
}

/**
 * Determine whether a newly created file path should have an extension appended.
 *
 * @param {string} filePath
 * @param {{ ignoreFilenames?: string[], ignoreSegments?: string[] }} [options]
 * @returns {boolean}
 */
function shouldProcessFile(filePath, options) {
	if (typeof filePath !== 'string' || !filePath.trim()) {
		return false;
	}

	const segments = filePath.split(/[/\\]+/).filter(Boolean);
	if (segments.length === 0) {
		return false;
	}

	const baseName = segments[segments.length - 1];
	if (!baseName || baseName.startsWith('.') || baseName.includes('.')) {
		return false;
	}

	const extraIgnoredNames =
		options && Array.isArray(options.ignoreFilenames) ? options.ignoreFilenames : [];
	const ignoredNameSet = new Set(
		DEFAULT_IGNORED_FILENAMES.concat(extraIgnoredNames)
			.filter((name) => typeof name === 'string' && name.trim())
			.map((name) => name.trim().toLowerCase())
	);

	if (ignoredNameSet.has(baseName.toLowerCase())) {
		return false;
	}

	const extraIgnoredSegments =
		options && Array.isArray(options.ignoreSegments) ? options.ignoreSegments : [];
	const ignoredSegmentSet = new Set(
		DEFAULT_IGNORED_SEGMENTS.concat(extraIgnoredSegments)
			.filter((seg) => typeof seg === 'string' && seg.trim())
			.map((seg) => seg.trim().toLowerCase())
	);

	const dirSegments = segments.slice(0, -1);
	for (const segment of dirSegments) {
		if (ignoredSegmentSet.has(segment.toLowerCase())) {
			return false;
		}
	}

	return true;
}

module.exports = {
	BUILTIN_LANGUAGES,
	DEFAULT_IGNORED_FILENAMES,
	DEFAULT_IGNORED_SEGMENTS,
	normalizeExtension,
	getLanguageEntries,
	resolveLanguage,
	shouldProcessFile
};
