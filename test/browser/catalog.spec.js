import { rm } from 'node:fs/promises';
import { basename } from 'node:path';
import { test, expect } from '@playwright/test';
import { exampleFixture } from '../example-fixture.js';
import { buildPages } from '../../scripts/build-pages.js';

test('does not fetch behaviors when their example roots are absent', async ({
	page,
}) => {
	const requests = [];
	page.on('request', (request) => {
		if (/\/examples\/.*\.js$/.test(request.url()))
			requests.push(request.url());
	});
	await page.route('**/demo/behavior-scope.html', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: '<!doctype html><title>Behavior scope</title><main>Native fallback</main>',
		}),
	);
	await page.goto('/demo/behavior-scope.html');
	await page.evaluate(
		() => import(new URL('./example-behaviors.js', location.href).href),
	);
	await expect(page.getByRole('main')).toHaveText('Native fallback');
	expect(requests).toEqual([]);
});

test('prepares behavior transports before registering bootstrap examples', async ({
	page,
}) => {
	const requests = [];
	page.on('request', (request) => {
		if (new URL(request.url()).pathname === '/api/bootstrap')
			requests.push(request.url());
	});
	await page.goto('/demo/index.html');
	await expect(
		page.locator('#example9 datalist option').first(),
	).toBeAttached();
	expect(requests).toEqual([]);
});

test('real POST bootstrap preserves absent and empty bodies through native Request forwarding but rejects nonempty invalid JSON', async ({
	page,
}) => {
	await page.route('**/post-bootstrap-fixture.html', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: '<!doctype html><title>POST bootstrap fixture</title><div id="fixture"><dynamic-datalist endpoint="/api/bootstrap" method="post" bootstrap><label for="post-bootstrap">Search</label><input id="post-bootstrap" list="post-bootstrap-options"><datalist id="post-bootstrap-options"><option>Fallback</option></datalist></dynamic-datalist></div>',
		}),
	);
	await page.goto('/post-bootstrap-fixture.html');
	const result = await page.evaluate(async () => {
		const { installMock } = await import(
			new URL('/examples/assets/mock-api.js', location.href).href
		);
		const cleanup = installMock(document.querySelector('#fixture'));
		const transport = window.fetch;
		const request = new Request(new URL('/api/bootstrap', location.href), {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
		});
		const direct = await fetch(request).then((response) => response.json());
		const unused = !request.bodyUsed;
		const emptyRequest = new Request(
			new URL('/api/bootstrap', location.href),
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: '',
			},
		);
		const empty = await fetch(emptyRequest).then((response) =>
			response.json(),
		);
		const emptyUnused = !emptyRequest.bodyUsed;
		const failures = [];
		for (const body of [' \t\n', 'not JSON']) {
			failures.push(
				await fetch('/api/bootstrap', { method: 'POST', body }).then(
					() => 'response',
					(error) => error.name,
				),
			);
		}
		window.fetch = (input, init) =>
			transport(
				new Request(
					input instanceof Request
						? input
						: new URL(input, location.href),
					init,
				),
			);
		const forwarded = [];
		for (const body of [undefined, '']) {
			forwarded.push(
				(
					await fetch('/api/bootstrap', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						...(body === undefined ? {} : { body }),
					}).then((response) => response.json())
				).options,
			);
		}
		const errors = [];
		document
			.querySelector('dynamic-datalist')
			.addEventListener('dynamic-datalist:error', (event) => {
				errors.push(event.detail.error.message);
			});
		window.postBootstrapFixture = { cleanup, errors };
		await import(new URL('/define.js', location.href).href);
		return {
			direct: direct.options,
			unused,
			empty: empty.options,
			emptyUnused,
			forwarded,
			failures,
		};
	});
	expect(result).toEqual({
		direct: ['Popular option', 'Featured option', 'Recently used option'],
		unused: true,
		empty: ['Popular option', 'Featured option', 'Recently used option'],
		emptyUnused: true,
		forwarded: [
			['Popular option', 'Featured option', 'Recently used option'],
			['Popular option', 'Featured option', 'Recently used option'],
		],
		failures: ['SyntaxError', 'SyntaxError'],
	});
	await expect(page.locator('#post-bootstrap-options option')).toHaveText([
		'Popular option',
		'Featured option',
		'Recently used option',
	]);
	expect(
		await page.evaluate(() => {
			const { cleanup, errors } = window.postBootstrapFixture;
			cleanup();
			delete window.postBootstrapFixture;
			return errors;
		}),
	).toEqual([]);
});

test('native Request bodies, init overrides, and forwarding wrappers preserve queries and abort deferred reads safely', async ({
	page,
}) => {
	await page.route('**/request-fixture.html', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: '<!doctype html><title>Request fixture</title><div id="fixture"><dynamic-datalist endpoint="/api/lookup"><input></dynamic-datalist></div>',
		}),
	);
	await page.goto('/request-fixture.html');
	const result = await page.evaluate(async () => {
		const { installMock } = await import(
			new URL('/examples/assets/mock-api.js', location.href).href
		);
		const root = document.querySelector('#fixture');
		const cleanup = installMock(root);
		const firstOption = async (...args) =>
			(await (await fetch(...args)).json()).options[0];
		const url = new URL('/api/lookup', location.href);
		const request = new Request(url, {
			method: 'POST',
			body: '{"query":"Oak"}',
		});
		const direct = await firstOption(request);
		const unused = !request.bodyUsed;
		const originalBody = await request.text();
		const aborted = new AbortController();
		aborted.abort();
		const overridden = new Request(url, {
			method: 'POST',
			body: '{"query":"Old"}',
			signal: aborted.signal,
		});
		const bodyOverride = await firstOption(overridden, {
			body: '{"query":"Birch"}',
			signal: new AbortController().signal,
		});
		const overriddenOriginal = await overridden.text();
		const methodOverride = await firstOption(new Request(url), {
			method: 'POST',
			body: '{"query":"Pine"}',
		});
		const transport = window.fetch;
		window.fetch = (input, init) => transport(new Request(input, init));
		const forwarded = await firstOption(url, {
			method: 'POST',
			body: '{"query":"Elm"}',
		});
		window.fetch = transport;
		const invalid = await fetch(
			new Request(url, { method: 'POST', body: 'not JSON' }),
		).then(
			() => 'response',
			(error) => error.name,
		);
		cleanup();

		const cancellations = [];
		for (const action of ['cleanup', 'abort']) {
			const dispose = installMock(root);
			const text = Request.prototype.text;
			const nativeTimeout = window.setTimeout;
			let release;
			let started = false;
			let scheduled = 0;
			const gate = new Promise((resolve) => {
				release = resolve;
			});
			Request.prototype.text = async function () {
				started = true;
				const value = await text.call(this);
				await gate;
				return value;
			};
			window.setTimeout = (callback, delay, ...args) => {
				if (delay === 100) scheduled++;
				return nativeTimeout(callback, delay, ...args);
			};
			let replacement;
			try {
				const controller = new AbortController();
				const input = new Request(url, {
					method: 'POST',
					body: '{"query":"Oak"}',
					signal: controller.signal,
				});
				const outcome = fetch(input).then(
					() => 'response',
					(error) => error.name,
				);
				if (action === 'cleanup') dispose();
				else controller.abort();
				const status = await outcome;
				dispose();
				replacement = installMock(root);
				release();
				await new Promise((resolve) => nativeTimeout(resolve, 150));
				cancellations.push({
					action,
					started,
					status,
					scheduled,
					unused: !input.bodyUsed,
				});
			} finally {
				release();
				dispose();
				replacement?.();
				Request.prototype.text = text;
				window.setTimeout = nativeTimeout;
			}
		}
		return {
			direct,
			unused,
			originalBody,
			bodyOverride,
			overriddenOriginal,
			methodOverride,
			forwarded,
			invalid,
			cancellations,
		};
	});
	expect(result).toEqual({
		direct: 'Lookup: Oak (Item 1)',
		unused: true,
		originalBody: '{"query":"Oak"}',
		bodyOverride: 'Lookup: Birch (Item 1)',
		overriddenOriginal: '{"query":"Old"}',
		methodOverride: 'Lookup: Pine (Item 1)',
		forwarded: 'Lookup: Elm (Item 1)',
		invalid: 'SyntaxError',
		cancellations: ['cleanup', 'abort'].map((action) => ({
			action,
			started: true,
			status: 'AbortError',
			scheduled: 0,
			unused: true,
		})),
	});
});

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
