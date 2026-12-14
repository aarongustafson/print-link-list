import { test, expect } from '@playwright/test';

async function fixture(page, body) {
	await page.route('**/phase1-fixture.html', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html lang="en"><title>Print API test</title>
				${body}</html>`,
		}),
	);
	await page.goto('/phase1-fixture.html');
}

test('live relabeling preserves focused print destinations and source content', async ({
	page,
}) => {
	await fixture(
		page,
		`<main>
			<a href="https://example.com/guide"><strong>Guide</strong></a>
			<q cite="https://example.com/source">Quotation</q>
		</main>
		<print-link-list></print-link-list>`,
	);
	await page.addScriptTag({ type: 'module', url: '/define.js' });
	await page.waitForFunction(() => customElements.get('print-link-list'));
	await page.emulateMedia({ media: 'print' });
	const destination = page
		.locator('print-link-list')
		.getByRole('link')
		.first();
	await destination.focus();
	await expect(destination).toBeFocused();

	const result = await page.evaluate(() => {
		const list = document.querySelector('print-link-list');
		const source = document.querySelector('strong');
		const marker = document.querySelector('q').nextElementSibling;
		const link = list.shadowRoot.activeElement;
		const updates = [];
		list.addEventListener('print-link-list:update', (event) => {
			updates.push({
				detail: event.detail,
				bubbles: event.bubbles,
				composed: event.composed,
				cancelable: event.cancelable,
				text: marker.textContent,
			});
		});
		list.heading = 'Quellen';
		list.labelSource = 'Quelle';
		list.labelSource = '';
		return {
			sameSource: source === document.querySelector('strong'),
			sameMarker:
				marker === document.querySelector('q').nextElementSibling,
			sameLink: link === list.shadowRoot.activeElement,
			updates,
		};
	});

	expect(result).toEqual({
		sameSource: true,
		sameMarker: true,
		sameLink: true,
		updates: ['Quelle 2', '2'].map((text) => ({
			detail: { destinations: 2, references: 2 },
			bubbles: true,
			composed: true,
			cancelable: false,
			text,
		})),
	});
	await expect(destination).toBeFocused();
	await expect(
		page
			.locator('print-link-list')
			.getByRole('heading', { name: 'Quellen' }),
	).toBeVisible();
	await expect(
		page.locator('[data-print-link-list-marker]').last(),
	).toHaveAttribute('aria-hidden', 'true');
});

for (const connected of [true, false]) {
	test(`replays properties assigned before ${connected ? 'connected' : 'detached'} upgrade`, async ({
		page,
	}) => {
		await fixture(
			page,
			'<article id="source"><q cite="/source">Quotation</q></article>',
		);
		await page.evaluate((attach) => {
			const list = document.createElement('print-link-list');
			list.target = '#source';
			list.heading = 'Quellen';
			list.labelSource = '';
			window.pendingList = list;
			if (attach) document.body.append(list);
		}, connected);
		await page.addScriptTag({ type: 'module', url: '/define.js' });
		await page.waitForFunction(() => customElements.get('print-link-list'));
		if (!connected) {
			await page.evaluate(() => {
				customElements.upgrade(window.pendingList);
				document.body.append(window.pendingList);
			});
		}
		expect(
			await page.evaluate(() => {
				const list = window.pendingList;
				return {
					target: list.getAttribute('target'),
					heading: list.getAttribute('heading'),
					labelSource: list.getAttribute('label-source'),
					ownProperties: ['target', 'heading', 'labelSource'].filter(
						(name) => Object.hasOwn(list, name),
					),
					marker: document.querySelector(
						'[data-print-link-list-marker]',
					).textContent,
				};
			}),
		).toEqual({
			target: '#source',
			heading: 'Quellen',
			labelSource: '',
			ownProperties: [],
			marker: '1',
		});
	});
}
