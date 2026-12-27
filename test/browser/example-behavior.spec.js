import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { serveDemo } from './demo-fixture.js';

test('the copied dynamic snippet supports its Document-root setup and native print button', async ({
	page,
}) => {
	const html = await readFile(
		new URL('../../demo/index.html', import.meta.url),
		'utf8',
	);
	await serveDemo(page, {
		transformHtml: () =>
			'<!doctype html><title>Copied print example</title>',
	});
	await page.goto('http://code-demo.test/demo/index.html');
	const snippet = await page.evaluate((source) => {
		const document = new DOMParser().parseFromString(source, 'text/html');
		return document.querySelector('#dynamic-links pre code').textContent;
	}, html);
	await page.setContent(snippet);
	await page.evaluate(async () => {
		await import(new URL('../define.js', location.href).href);
		window.printCalls = 0;
		window.print = () => window.printCalls++;
	});
	const add = page.getByRole('button', { name: 'Add another link' });
	await add.click();
	await expect(page.locator('#added-count')).toHaveText('1');
	await expect(page.locator('.dynamic-content p')).toHaveCount(2);
	await page.getByRole('button', { name: 'Open print dialog' }).click();
	expect(await page.evaluate(() => window.printCalls)).toBe(1);
});

test('dynamic example cleanup prevents duplicate handlers when remounted', async ({
	page,
}) => {
	await serveDemo(page);
	await page.goto('http://code-demo.test/demo/index.html');
	await page.getByRole('button', { name: 'Add another link' }).click();
	await expect(page.locator('#added-count')).toHaveText('1');
	const counts = await page.evaluate(async () => {
		const { mount } = await import(
			new URL('../examples/dynamic-links/behavior.js', location.href).href
		);
		const root = document.querySelector('#dynamic-example').cloneNode(true);
		document.body.append(root);
		const button = root.querySelector('#add-link');
		const output = root.querySelector('#added-count');
		const cleanup = mount(root);
		cleanup();
		button.click();
		const stopped = output.textContent;
		const stopAgain = mount(root);
		button.click();
		const resumed = output.textContent;
		stopAgain();
		root.remove();
		return { stopped, resumed };
	});
	expect(counts).toEqual({ stopped: '1', resumed: '2' });
});

test('failed registration explains printable native fallback without enabling actions', async ({
	page,
}) => {
	await serveDemo(page);
	await page.route('**/define.js', (route) => route.abort());
	await page.goto('http://code-demo.test/demo/index.html');
	await expect(page.locator('#component-status')).toHaveText(
		'The numbered lists could not load. Original links and citations remain readable and printable.',
	);
	await expect(page.locator('#default-example a').first()).toBeVisible();
	await expect(page.locator('.actions').first()).toBeHidden();
});
