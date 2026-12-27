import { test, expect } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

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
