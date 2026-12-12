import { defineDynamicDatalist } from '@aarongustafson/dynamic-datalist/define.js';

const registered: boolean = defineDynamicDatalist();
const element = document.createElement('dynamic-datalist');
element.endpoint = null;
element.addEventListener('dynamic-datalist:update', ({ detail }) => {
	const options: string[] = detail.options;
	void options;
});
void registered;
