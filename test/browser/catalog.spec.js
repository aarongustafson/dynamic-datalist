import { rm } from 'node:fs/promises';
import { basename } from 'node:path';
import { test, expect } from '@playwright/test';
import { exampleFixture } from '../example-fixture.js';
import { buildPages } from '../../scripts/build-pages.js';

test('isolated Pages artifact includes simulation modules and root-scoped catalog teardown', async ({
	page,
}) => {
	const cwd = await exampleFixture();
	try {
		await buildPages({ cwd });
		const prefix = `/${basename(cwd)}/_site`;
		const missing = [];
		page.on('response', (response) => {
			if (response.url().includes(prefix) && response.status() >= 400)
				missing.push(response.url());
		});
		await page.route('https://cdn.jsdelivr.net/**', (route) =>
			route.abort(),
		);
		await page.goto(`${prefix}/demo/index.html`);
		await expect(page.locator('#log9')).toContainText('Received 3 options');
		await page.locator('#search1').pressSequentially('Maple');
		await expect(page.locator('#log1')).toContainText('Maple - Result 1');
		const result = await page.evaluate(async (prefix) => {
			const { mount } = await import(
				`${prefix}/examples/event-handling/behavior.js`
			);
			const original = window.fetch;
			const roots = ['/api/lookup', '/api/terms'].map((endpoint) => {
				const root = document.createElement('div');
				root.innerHTML = `<dynamic-datalist endpoint="${endpoint}"><label>Lookup<input /></label></dynamic-datalist><div class="log"></div>`;
				document.body.append(root);
				return root;
			});
			const cleanups = roots.map((root) => mount(root));
			const first = await fetch('/api/lookup', {
				method: 'POST',
				body: '{"query":"Oak"}',
			}).then((response) => response.json());
			cleanups[0]();
			roots[0].remove();
			const second = await fetch('/api/terms?term=Elm').then((response) =>
				response.json(),
			);
			cleanups[1]();
			const log = roots[1].querySelector('.log');
			const before = log.textContent;
			roots[1].querySelector('dynamic-datalist').dispatchEvent(
				new CustomEvent('dynamic-datalist:error', {
					detail: { error: new Error('Removed') },
				}),
			);
			const removed = log.textContent === before;
			roots[1].remove();
			return {
				first: first.options[0],
				second: second.options[0],
				removed,
				preserved: window.fetch === original,
			};
		}, prefix);
		expect(result).toEqual({
			first: 'Lookup: Oak (Item 1)',
			second: 'Term: Elm (Definition 1)',
			removed: true,
			preserved: true,
		});
		expect(missing).toEqual([]);
	} finally {
		await page.goto('about:blank');
		await rm(cwd, { recursive: true, force: true });
	}
});
