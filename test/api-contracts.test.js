import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const readJSON = (path) => JSON.parse(readFileSync(path, 'utf8'));

it('describes all reflected configuration and concrete event details', () => {
	const manifest = readJSON('custom-elements.json');
	const component = manifest.modules
		.flatMap((module) => module.declarations || [])
		.find((declaration) => declaration.name === 'DynamicDatalistElement');
	for (const attribute of component.attributes) {
		const member = component.members.find(
			(candidate) => candidate.name === attribute.fieldName,
		);
		expect(member, attribute.name).toMatchObject({
			kind: 'field',
			attribute: attribute.name,
		});
	}
	for (const event of component.events) {
		expect(event.type.text).toContain('CustomEvent<');
		expect(event.type.text).toContain('input: HTMLInputElement');
		expect(event.type.text).toContain('datalist: HTMLDataListElement');
	}
	expect(
		component.events.find((event) => event.name.endsWith(':update')).type
			.text,
	).toContain('options: string[]');
});

it('publishes typed registration and class-only entry points', () => {
	const pkg = readJSON('package.json');
	expect(pkg.exports['./define.js'].types).toBe('./define.d.ts');
	expect(pkg.files).toContain('define.d.ts');
	const modules = readJSON('custom-elements.json').modules;
	expect(
		modules.find((module) => module.path === 'index.js').exports,
	).toContainEqual(
		expect.objectContaining({
			kind: 'js',
			name: 'DynamicDatalistElement',
		}),
	);
	expect(
		modules.find((module) => module.path === 'define.js').exports,
	).toContainEqual(
		expect.objectContaining({
			kind: 'js',
			name: 'defineDynamicDatalist',
		}),
	);
});
