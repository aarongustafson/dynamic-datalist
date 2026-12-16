import { installMock } from '../assets/mock-api.js';

export function mount(root) {
	const release = installMock(root);
	const element = root.querySelector('dynamic-datalist');
	const log = root.querySelector('.log');
	if (!element || !log) return release;

	function ready() {
		log.textContent = 'Ready: Component initialized';
		log.className = 'log';
	}

	function updated(event) {
		const options = event.detail.options;
		if (!Array.isArray(options)) return;
		log.textContent = `Updated: Received ${options.length} option${options.length !== 1 ? 's' : ''}: ${options.slice(0, 3).join(', ')}${options.length > 3 ? ', ...' : ''}`;
		log.className = 'log';
	}

	function failed(event) {
		log.textContent = `Error: ${event.detail.error.message}. You can still type a value; existing suggestions remain available.`;
		log.className = 'log error';
	}

	element.addEventListener('dynamic-datalist:ready', ready);
	element.addEventListener('dynamic-datalist:update', updated);
	element.addEventListener('dynamic-datalist:error', failed);
	return () => {
		element.removeEventListener('dynamic-datalist:ready', ready);
		element.removeEventListener('dynamic-datalist:update', updated);
		element.removeEventListener('dynamic-datalist:error', failed);
		release();
	};
}
