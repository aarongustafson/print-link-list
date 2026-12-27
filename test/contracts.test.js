import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path) => readFile(resolve(process.cwd(), path), 'utf8');

describe('demo and publishing contracts', () => {
	it('describes the actual public module exports and registration in the manifest', async () => {
		const manifest = JSON.parse(await read('custom-elements.json'));
		for (const name of ['index', 'print-link-list', 'define']) {
			const path = `${name}.js`;
			const module = manifest.modules.find(
				(entry) => entry.path === path,
			);
			expect(module, path).toBeDefined();
			const exports = await import(`../${name}.js`);
			expect(
				module.exports
					.filter((entry) => entry.kind === 'js')
					.map((entry) => entry.name)
					.sort(),
			).toEqual(Object.keys(exports).sort());
			for (const entry of module.exports) {
				const source = manifest.modules.find(
					(candidate) => candidate.path === entry.declaration.module,
				);
				expect(
					source.declarations?.some(
						(declaration) =>
							declaration.name === entry.declaration.name,
					),
					`${path}: ${entry.name} resolves to a declaration`,
				).toBe(true);
			}
		}
		expect(
			manifest.modules
				.find((module) => module.path === 'define.js')
				.exports.find(
					(entry) => entry.kind === 'custom-element-definition',
				),
		).toMatchObject({
			name: 'print-link-list',
			declaration: {
				name: 'PrintLinkListElement',
				module: 'print-link-list.js',
			},
		});
	});

	it('trims block-edge margins inside demo sections', async () => {
		const styles = await read('demo/demo-shell.css');
		expect(styles).toMatch(
			/\.demo-section(?:,\s*\.api-reference)?\s*\{[^}]*\bmargin-trim:\s*block;/,
		);
	});

	it('retains the version update, staging, and push automation', async () => {
		const manifest = JSON.parse(await read('package.json'));
		expect(manifest.scripts.version).toBe(
			'node scripts/update-demo-versions.js && npm run examples:build -- --stage && git add examples/class-registration/registration.html',
		);
		expect(manifest.scripts.postversion).toBe('git push --follow-tags');
		const esm = await read('demo/esm.html');
		expect(esm.split(`${manifest.name}@${manifest.version}/`)).toHaveLength(
			3,
		);
	});

	it('keeps printed generated links inherited without changing native printing', async () => {
		const runtime = await read('print-link-list.js');
		expect(runtime).toMatch(/a\s*\{\s*color: inherit;/);
		expect(runtime).not.toContain('forced-color-adjust: none');
		expect(runtime).not.toContain('window.print =');
	});

	it('keeps local examples free of global focus and forced-color overrides', async () => {
		const css = await read('demo/styles.css');
		expect(css).not.toMatch(
			/GrayText|ActiveText|SelectedItem|AccentColor|Highlight/,
		);
		expect(css).not.toContain(':focus-visible');
		expect(css).not.toContain('forced-color-adjust: none');
	});
});
