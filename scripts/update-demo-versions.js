#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

// Read the current version from package.json
const packageJson = JSON.parse(
	readFileSync(join(rootDir, 'package.json'), 'utf-8'),
);
const version = packageJson.version;
const packageName = packageJson.name;

// Update the authored registration before rebuilding generated output.
const esmPath = join(
	rootDir,
	'examples',
	'class-registration',
	'registration.html',
);
let esmContent = readFileSync(esmPath, 'utf-8');

// Replace version in the esm.sh URL
esmContent = esmContent.replace(
	new RegExp(
		`(${packageName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}@)\\d+\\.\\d+\\.\\d+(?:-[\\da-zA-Z.-]+)?(?:\\+[\\da-zA-Z.-]+)?/`,
		'g',
	),
	`$1${version}/`,
);

writeFileSync(esmPath, esmContent, 'utf-8');

console.log(`✓ Updated authored esm.sh registration to version ${version}`);
