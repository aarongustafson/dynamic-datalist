import { DynamicDatalistElement } from '@aarongustafson/dynamic-datalist';

const element = new DynamicDatalistElement();
const endpoint: string | null = element.endpoint;
element.endpoint = null;
element.endpoint = undefined;
element.method = null;
element.key = undefined;
element.bootstrap = true;
element.addEventListener('dynamic-datalist:ready', ({ detail }) => {
	const input: HTMLInputElement = detail.input;
	const list: HTMLDataListElement = detail.datalist;
	void [input, list];
});
element.addEventListener('dynamic-datalist:update', ({ detail }) => {
	const options: string[] = detail.options;
	void options;
});
element.addEventListener('dynamic-datalist:error', ({ detail }) => {
	if (detail.error instanceof Error) console.error(detail.error.message);
	// @ts-expect-error Caught failures must be narrowed before reading properties.
	console.error(detail.error.message);
});
void endpoint;
