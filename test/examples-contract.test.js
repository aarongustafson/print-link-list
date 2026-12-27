import { execFileSync } from 'node:child_process';
import {
	cp,
	mkdtemp,
	readFile,
	rm,
	symlink,
	writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('regenerates and stages the catalog and authored registration during versioning', async () => {
	const root = await mkdtemp(join(tmpdir(), 'print-link-list-version-'));
	try {
		const pkg = JSON.parse(await readFile('package.json', 'utf8'));
		const index = JSON.parse(await readFile('examples/index.json', 'utf8'));
		for (const file of new Set([
			'examples',
			'scripts',
			'demo',
			'package.json',
			'.prettierrc',
			...index.publicFiles,
		]))
			await cp(file, join(root, file), { recursive: true });
		await writeFile(join(root, '.gitignore'), 'node_modules/\n');
		await symlink(resolve('node_modules'), join(root, 'node_modules'));
		const git = (...args) =>
			execFileSync('git', args, {
				cwd: root,
				encoding: 'utf8',
			});
		git('init', '--quiet');
		git('add', '.');
		const version = '9.8.7-review.1+fixture';
		await writeFile(
			join(root, 'package.json'),
			JSON.stringify({ ...pkg, version }),
		);
		execFileSync(process.execPath, ['--run', 'version'], { cwd: root });
		const catalog = JSON.parse(git('show', ':examples/catalog.json'));
		expect(catalog.component.version).toBe(version);
		for (const file of [
			'demo/esm.html',
			'examples/class-registration/registration.html',
		])
			expect(git('show', `:${file}`)).toContain(
				`print-link-list@${version}/`,
			);
		execFileSync(
			process.execPath,
			['scripts/build-examples.js', '--check'],
			{ cwd: root },
		);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
}, 15000);

it('publishes authored examples with confined targets and complete copied behavior', async () => {
	const pkg = JSON.parse(await readFile('package.json', 'utf8'));
	const catalog = JSON.parse(await readFile('examples/catalog.json', 'utf8'));
	expect(pkg.exports['./examples/catalog.json']).toBe(
		'./examples/catalog.json',
	);
	expect(catalog.component).toMatchObject({
		package: pkg.name,
		tagName: 'print-link-list',
		version: pkg.version,
	});
	for (const example of catalog.examples) {
		const template = document.createElement('template');
		template.innerHTML = example.html;
		const component = template.content.querySelector('print-link-list');
		const target = template.content.querySelector(
			component.getAttribute('target'),
		);
		expect(target, example.id).not.toBeNull();
		expect(target.contains(component), example.id).toBe(true);
		if (example.behavior)
			expect(
				example.sources.some(
					({ language }) => language === 'javascript',
				),
			).toBe(true);
	}
	for (const file of ['index', 'esm', 'unpkg']) {
		const html = await readFile(`demo/${file}.html`, 'utf8');
		expect(html).not.toContain('COMPONENT-NAME');
		expect(html).toContain('&lt;print-link-list&gt;');
		expect(html).toContain('presentation="linear"');
	}
});
