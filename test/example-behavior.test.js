import { afterEach, expect, it, vi } from 'vitest';

const originalFetch = globalThis.fetch;
afterEach(() => {
	vi.restoreAllMocks();
	globalThis.fetch = originalFetch;
	document.body.replaceChildren();
	vi.useRealTimers();
});

it('reads native Request POST bodies without consuming them and composes with Request-forwarding wrappers', async () => {
	const { installMock } = await import('../examples/assets/mock-api.js');
	const cleanup = installMock(root('/api/lookup'));
	try {
		const request = new Request(new URL('/api/lookup', document.baseURI), {
			method: 'POST',
			body: '{"query":"Oak"}',
		});
		const response = await fetch(request);
		expect((await response.json()).options[0]).toBe('Lookup: Oak (Item 1)');
		expect(request.bodyUsed).toBe(false);
		expect(await request.text()).toBe('{"query":"Oak"}');

		const transport = globalThis.fetch;
		globalThis.fetch = (input, init) =>
			transport(new Request(new URL(input, document.baseURI), init));
		const forwarded = await fetch('/api/lookup', {
			method: 'POST',
			body: '{"query":"Elm"}',
		});
		expect((await forwarded.json()).options[0]).toBe(
			'Lookup: Elm (Item 1)',
		);
		globalThis.fetch = transport;
	} finally {
		cleanup();
	}
});

it.each(['cleanup', 'abort'])(
	'does not schedule or respond after %s during an asynchronous cloned body read',
	async (action) => {
		vi.useFakeTimers();
		const { installMock } = await import('../examples/assets/mock-api.js');
		const cleanup = installMock(root('/api/lookup'));
		let release;
		const gate = new Promise((resolve) => {
			release = resolve;
		});
		const text = Request.prototype.text;
		const reading = vi
			.spyOn(Request.prototype, 'text')
			.mockImplementation(async function () {
				const body = await text.call(this);
				await gate;
				return body;
			});
		try {
			const controller = new AbortController();
			const request = new Request(
				new URL('/api/lookup', document.baseURI),
				{
					method: 'POST',
					body: '{"query":"Oak"}',
					signal: controller.signal,
				},
			);
			const outcome = fetch(request).then(
				() => 'response',
				(error) => error.name,
			);
			expect(reading).toHaveBeenCalledOnce();
			if (action === 'cleanup') cleanup();
			else controller.abort();
			expect(await outcome).toBe('AbortError');
			release();
			await vi.runAllTimersAsync();
			expect(vi.getTimerCount()).toBe(0);
			expect(request.bodyUsed).toBe(false);
		} finally {
			release();
			cleanup();
		}
	},
);

it('rejects invalid POST JSON instead of substituting an empty query', async () => {
	const { installMock } = await import('../examples/assets/mock-api.js');
	const cleanup = installMock(root('/api/lookup'));
	try {
		await expect(
			fetch(
				new Request(new URL('/api/lookup', document.baseURI), {
					method: 'POST',
					body: 'not JSON',
				}),
			),
		).rejects.toBeInstanceOf(SyntaxError);
		await expect(
			fetch('/api/lookup', { method: 'POST', body: ' \t\n' }),
		).rejects.toBeInstanceOf(SyntaxError);
	} finally {
		cleanup();
	}
});

it.each([undefined, ''])(
	'preserves no-query POST bootstrap for body %j',
	async (body) => {
		const { installMock } = await import('../examples/assets/mock-api.js');
		const cleanup = installMock(root('/api/bootstrap'));
		try {
			const response = await fetch('/api/bootstrap', {
				method: 'POST',
				...(body === undefined ? {} : { body }),
			});
			expect((await response.json()).options).toEqual([
				'Popular option',
				'Featured option',
				'Recently used option',
			]);
		} finally {
			cleanup();
		}
	},
);

function root(endpoint = '/api/search') {
	const root = document.createElement('div');
	root.innerHTML = `<dynamic-datalist endpoint="${endpoint}"><input /></dynamic-datalist><div class="log"></div>`;
	return root;
}

it('shares fixture transport across concurrent roots and restores only its own wrapper', async () => {
	const { mount } = await import('../examples/event-handling/behavior.js');
	const fallback = vi.fn(async () => 'real response');
	globalThis.fetch = fallback;
	const first = mount(root());
	const wrapped = globalThis.fetch;
	const second = mount(root('/api/lookup'));
	expect(globalThis.fetch).toBe(wrapped);
	await expect(fetch('/unrelated')).resolves.toBe('real response');
	const response = await fetch('/api/lookup', {
		method: 'POST',
		body: JSON.stringify({ query: 'Oak' }),
	});
	expect((await response.json()).options[0]).toBe('Lookup: Oak (Item 1)');
	first();
	expect(globalThis.fetch).toBe(wrapped);
	const externalWrapper = vi.fn(wrapped);
	globalThis.fetch = externalWrapper;
	second();
	second();
	expect(globalThis.fetch).toBe(externalWrapper);
	await expect(fetch('/api/search?query=left')).resolves.toBe(
		'real response',
	);
});

it('aborts pending simulated requests and removes root-scoped text-only feedback on cleanup', async () => {
	vi.useFakeTimers();
	const { mount } = await import('../examples/event-handling/behavior.js');
	const example = root();
	const cleanup = mount(example);
	const element = example.querySelector('dynamic-datalist');
	element.dispatchEvent(
		new CustomEvent('dynamic-datalist:error', {
			detail: { error: new Error('<img src=x>') },
		}),
	);
	expect(example.querySelector('.log').textContent).toContain('<img src=x>');
	expect(example.querySelector('.log img')).toBeNull();
	const controller = new AbortController();
	const timers = vi.getTimerCount();
	const pending = fetch('/api/search?query=test', {
		signal: controller.signal,
	});
	const rejected = expect(pending).rejects.toMatchObject({
		name: 'AbortError',
	});
	controller.abort();
	await rejected;
	cleanup();
	expect(vi.getTimerCount()).toBe(timers);
	const text = example.querySelector('.log').textContent;
	element.dispatchEvent(new CustomEvent('dynamic-datalist:ready'));
	expect(example.querySelector('.log').textContent).toBe(text);
});

it('retains independently mounted leases on one root and cancels pending work on the last cleanup', async () => {
	vi.useFakeTimers();
	const { installMock } = await import('../examples/assets/mock-api.js');
	const example = root();
	const first = installMock(example);
	const wrapped = globalThis.fetch;
	const second = installMock(example);
	first();
	expect(globalThis.fetch).toBe(wrapped);
	const request = fetch('/api/search?query=pending');
	const rejected = expect(request).rejects.toMatchObject({
		name: 'AbortError',
	});
	second();
	await rejected;
	expect(globalThis.fetch).toBe(originalFetch);
	expect(vi.getTimerCount()).toBe(0);
});

it('keeps bootstrap transport mounted for CDN examples without feedback logs', async () => {
	const { mount } = await import('../examples/event-handling/behavior.js');
	const example = root('/api/demo');
	example.querySelector('.log').remove();
	const cleanup = mount(example);
	try {
		const response = await fetch('/api/demo');
		expect((await response.json()).options[0]).toBe('Popular - Option 1');
	} finally {
		cleanup();
	}
});
