import { expect, test } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

test('native ready association and stale JSON survive a reconnect without losing entered text', async ({
	page,
}) => {
	await page.route('**/lifecycle-fixture', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html lang="en"><title>Lifecycle fixture</title>
<dynamic-datalist endpoint="/api/search" bootstrap>
  <label for="query">Search</label>
  <input id="query" list="choices">
  <datalist id="choices"><option>Authored choice</option></datalist>
</dynamic-datalist>
<script type="module">
import { DynamicDatalistElement } from '/dynamic-datalist.js';
window.readyAssociations = [];
document.querySelector('dynamic-datalist').addEventListener('dynamic-datalist:ready', ({ detail }) => {
  readyAssociations.push(detail.input.list === detail.datalist && detail.datalist.isConnected);
  if (readyAssociations.length === 1) {
    detail.input.value = 'Keep this value';
    detail.input.dispatchEvent(new KeyboardEvent('keyup'));
  }
});
window.fetch = async (url, { signal }) => {
  window.requestURL = url;
  window.requestSignal = signal;
  return { ok: true, json: () => new Promise(resolve => { window.finishJSON = resolve; }) };
};
customElements.define('dynamic-datalist', DynamicDatalistElement);
</script></html>`,
		}),
	);
	await page.goto('/lifecycle-fixture');
	await expect
		.poll(() => page.evaluate(() => window.readyAssociations))
		.toEqual([true]);
	const input = page.getByRole('combobox', { name: 'Search' });
	await input.focus();
	await expect
		.poll(() => page.evaluate(() => window.requestURL))
		.toBe('/api/search?query=Keep+this+value');
	await expect
		.poll(() => page.evaluate(() => typeof window.finishJSON))
		.toBe('function');
	await page.evaluate(() => {
		window.oldJSON = window.finishJSON;
		window.oldSignal = window.requestSignal;
		const element = document.querySelector('dynamic-datalist');
		element.remove();
		document.body.appendChild(element);
	});
	await expect
		.poll(() => page.evaluate(() => window.readyAssociations))
		.toEqual([true, true]);
	await page.evaluate(() => window.oldJSON({ options: ['Stale result'] }));
	await expect(input).toHaveValue('Keep this value');
	await expect(page.locator('#choices option')).toHaveText([
		'Authored choice',
	]);
	expect(await page.evaluate(() => window.oldSignal.aborted)).toBe(true);
});

for (const delayed of [false, true]) {
	test(`demo tabs preserve native input, list, focus and fetched options${delayed ? ' after delayed loading' : ''}`, async ({
		page,
	}) => {
		await serveDemo(page, { tabs: true });
		let release;
		const loading = new Promise((resolve) => {
			release = resolve;
		});
		if (delayed) {
			await page.route(
				'https://cdn.jsdelivr.net/npm/@aarongustafson/tabbed-interface@3.2.0/define.js',
				async (route) => {
					await loading;
					await route.fallback();
				},
			);
		}
		await page.goto('http://code-demo.test/demo/index.html', {
			waitUntil: 'domcontentloaded',
		});
		const control = page.locator('#example1');
		const host = page
			.locator('tabbed-interface[data-demo-tabs]')
			.filter({ has: control });
		const toggle = page.locator('#demo-tabs-controls button');
		const input = control.locator('input');
		await expect
			.poll(() => input.evaluate((node) => Boolean(node.list)))
			.toBe(true);
		if (!delayed) {
			await expect(toggle).toHaveAttribute('aria-pressed', 'true');
			await host
				.getByRole('tab', { name: 'Live example', exact: true })
				.click();
		}
		await input.focus();
		await page.keyboard.type('Kept value');
		await expect
			.poll(() => input.evaluate((node) => node.list.options.length))
			.toBe(5);
		const originalInput = await input.elementHandle();
		const originalList = await input.evaluateHandle((node) => node.list);
		await control.evaluate((node) => {
			node.dataset.readyCount = '0';
			node.addEventListener('dynamic-datalist:ready', () => {
				node.dataset.readyCount = String(
					Number(node.dataset.readyCount) + 1,
				);
			});
		});
		release();
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await expect(input).toBeFocused();
		for (const on of [false, true, false, true]) {
			await toggle.click();
			await expect(toggle).toHaveAttribute('aria-pressed', String(on));
			await expect(input).toHaveValue('Kept value');
			await expect(input).toBeVisible();
			await expect(control).toHaveAttribute('data-ready-count', '0');
			expect(
				await input.evaluate(
					(node, originals) =>
						node === originals.input &&
						node.list === originals.list,
					{ input: originalInput, list: originalList },
				),
			).toBe(true);
			await expect
				.poll(() => input.evaluate((node) => node.list.options.length))
				.toBe(5);
		}
	});
}
