import { mockResponses } from './responses.js';

let transport;

function installTransport() {
	const previous = globalThis.fetch;
	const state = { roots: new Set(), pending: new Set(), previous };
	const wrapper = (input, options = {}) => {
		const raw =
			typeof input === 'string' || input instanceof URL
				? String(input)
				: input.url;
		const url = new URL(raw, document.baseURI);
		const responder = mockResponses[url.pathname];
		if (!responder && url.pathname !== '/api/unavailable')
			return previous.call(globalThis, input, options);
		const owned = [...state.roots].some(({ elements }) =>
			elements.some((element) => {
				if (!element.hasAttribute('endpoint')) return false;
				const endpoint = new URL(
					element.getAttribute('endpoint'),
					document.baseURI,
				);
				return (
					endpoint.origin === url.origin &&
					endpoint.pathname === url.pathname
				);
			}),
		);
		if (!owned) return previous.call(globalThis, input, options);
		const signal = options.signal ?? input?.signal;
		if (signal?.aborted) return Promise.reject(signal.reason);
		let query =
			url.searchParams.get('query') ??
			url.searchParams.get('term') ??
			url.searchParams.get('username') ??
			'';
		if (options.method?.toUpperCase() === 'POST')
			query = Object.values(JSON.parse(options.body || '{}'))[0] || '';
		return new Promise((resolve, reject) => {
			const finish = () => {
				clearTimeout(timer);
				signal?.removeEventListener('abort', abort);
				state.pending.delete(abort);
			};
			const abort = () => {
				finish();
				reject(
					new DOMException(
						'The demo request was cancelled.',
						'AbortError',
					),
				);
			};
			const timer = setTimeout(() => {
				finish();
				resolve(
					new Response(
						JSON.stringify(
							responder
								? responder(query)
								: { error: 'Service unavailable' },
						),
						{
							status: responder ? 200 : 503,
							headers: { 'Content-Type': 'application/json' },
						},
					),
				);
			}, 100);
			state.pending.add(abort);
			signal?.addEventListener('abort', abort, { once: true });
		});
	};
	state.wrapper = wrapper;
	globalThis.fetch = wrapper;
	return state;
}

export function installMock(root) {
	if (!transport) transport = installTransport();
	const state = transport;
	const lease = { elements: [...root.querySelectorAll('dynamic-datalist')] };
	state.roots.add(lease);
	let active = true;
	return () => {
		if (!active) return;
		active = false;
		state.roots.delete(lease);
		if (state.roots.size) return;
		for (const abort of state.pending) abort();
		if (globalThis.fetch === state.wrapper)
			globalThis.fetch = state.previous;
		transport = undefined;
	};
}
