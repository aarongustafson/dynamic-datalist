import { afterEach, expect, it, vi } from 'vitest';

const originalFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = originalFetch;
	document.body.replaceChildren();
	vi.useRealTimers();
});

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
