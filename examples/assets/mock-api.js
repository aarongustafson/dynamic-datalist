import { mockResponses } from './responses.js';

let transport;

function installTransport() {
	const previous = globalThis.fetch;
	const state = { roots: new Set(), pending: new Set(), previous };
	const wrapper = async (input, options = {}) => {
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
		const request = new Request(
			input instanceof Request ? input.clone() : url,
			options,
		);
		const { signal } = request;
		if (signal.aborted) throw signal.reason;
		const urlQuery =
			url.searchParams.get('query') ??
			url.searchParams.get('term') ??
			url.searchParams.get('username') ??
			'';
		return new Promise((resolve, reject) => {
			let timer;
			let settled = false;
			const finish = (callback, value) => {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				signal.removeEventListener('abort', abort);
				state.pending.delete(abort);
				callback(value);
			};
			const abort = () => {
				finish(
					reject,
					signal.aborted
						? signal.reason
						: new DOMException(
								'The demo request was cancelled.',
								'AbortError',
							),
				);
			};
			state.pending.add(abort);
			signal.addEventListener('abort', abort, { once: true });
			const query =
				request.method === 'POST'
					? request
							.text()
							.then((body) =>
								body.length === 0
									? ''
									: Object.values(JSON.parse(body))[0] || '',
							)
					: Promise.resolve(urlQuery);
			query.then(
				(value) => {
					if (settled) return;
					timer = setTimeout(() => {
						finish(
							resolve,
							new Response(
								JSON.stringify(
									responder
										? responder(value)
										: { error: 'Service unavailable' },
								),
								{
									status: responder ? 200 : 503,
									headers: {
										'Content-Type': 'application/json',
									},
								},
							),
						);
					}, 100);
				},
				(error) => finish(reject, error),
			);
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
