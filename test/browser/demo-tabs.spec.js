import { test, expect } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

test('changing demo presentation preserves citation nodes, focus, and authored configuration', async ({
	page,
}) => {
	await serveDemo(page, { tabs: true });
	await page.goto('http://code-demo.test/demo/index.html');
	const example = page.locator('#localized-labels');
	const tabs = example.locator('tabbed-interface[data-demo-tabs]');
	await expect(tabs).toHaveCount(1);
	await expect(tabs.getByRole('tab')).toHaveCount(2);
	await tabs.getByRole('tab', { name: 'Live example', exact: true }).click();
	const sourceLink = example.getByRole('link', {
		name: 'introducción a la accesibilidad web',
		exact: true,
	});
	await sourceLink.focus();

	await page.evaluate(() => {
		const example = document.querySelector('#localized-labels');
		const list = example.querySelector('print-link-list');
		list.heading = 'Notas';
		list.labelSource = '';
		window.citationState = {
			list,
			citation: example.querySelector('q'),
			marker: example.querySelector('[data-print-link-list-marker]'),
			destination: list.shadowRoot.querySelector('a'),
			updates: 0,
		};
		list.addEventListener('print-link-list:update', () => {
			window.citationState.updates += 1;
		});
	});

	const toggle = page.locator('#demo-tabs-controls button');
	for (const layout of ['linear', 'tabs', 'linear', 'tabs']) {
		await toggle.evaluate((button) => button.click());
		await expect(tabs).toHaveAttribute('data-layout', layout);
		await expect(sourceLink).toBeFocused();
		expect(
			await page.evaluate(() => {
				const example = document.querySelector('#localized-labels');
				const state = window.citationState;
				const list = example.querySelector('print-link-list');
				return {
					sameList: list === state.list,
					sameCitation: example.querySelector('q') === state.citation,
					sameMarker:
						example.querySelector(
							'[data-print-link-list-marker]',
						) === state.marker,
					sameDestination:
						list.shadowRoot.querySelector('a') ===
						state.destination,
					heading: list.heading,
					labelSource: list.labelSource,
					markerText: state.marker.textContent,
					markerHidden: state.marker.getAttribute('aria-hidden'),
					updates: state.updates,
				};
			}),
		).toEqual({
			sameList: true,
			sameCitation: true,
			sameMarker: true,
			sameDestination: true,
			heading: 'Notas',
			labelSource: '',
			markerText: '1',
			markerHidden: 'true',
			updates: 0,
		});
	}
});
