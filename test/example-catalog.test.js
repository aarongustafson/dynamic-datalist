import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const json = async (file) => JSON.parse(await readFile(file, 'utf8'));

describe('authored example distribution', () => {
	it('rebuilds the catalog and demos from the same authored markup', async () => {
		const { buildExamples } = await import('../scripts/build-examples.js');
		const outputs = await buildExamples({ write: false });
		for (const [file, contents] of outputs)
			expect(await readFile(file, 'utf8'), file).toBe(
				contents.toString(),
			);
		const catalog = await json('examples/catalog.json');
		expect(catalog.examples.map(({ id }) => id)).toEqual([
			'basic-get',
			'bootstrap',
			'post-request',
			'custom-key',
			'existing-datalist',
			'product-search-example',
			'user-mentions',
			'address-autocomplete',
			'event-handling',
			'loading-errors',
			'esm-example',
			'unpkg-example',
		]);
		for (const example of catalog.examples) {
			expect(example.html).toContain('<dynamic-datalist');
			expect(
				example.sources.some(({ file }) => file === example.live.html),
			).toBe(true);
			expect(example.behaviorPath).toBeTruthy();
			const snippet = document.createElement('template');
			snippet.innerHTML = example.sources.find(
				({ file }) => file === example.live.html,
			).code;
			for (const element of snippet.content.querySelectorAll(
				'[for], [list], [aria-describedby]',
			))
				for (const attribute of ['for', 'list', 'aria-describedby'])
					for (const id of (element.getAttribute(attribute) || '')
						.split(/\s+/)
						.filter(Boolean))
						expect(
							snippet.content.getElementById(id),
							`${example.id}: ${attribute}=${id}`,
						).not.toBeNull();
		}
		expect(
			catalog.examples
				.slice(-2)
				.every((example) => example.storybook === false),
		).toBe(true);
	});

	it('publishes the catalog and its behavior closure, not authored pages', async () => {
		const pkg = await json('package.json');
		expect(pkg.exports['./examples/catalog.json']).toBe(
			'./examples/catalog.json',
		);
		expect(pkg.files).toContain('examples/catalog.json');
		expect(pkg.files).not.toContain('examples');
		const catalog = await json('examples/catalog.json');
		const packResult = JSON.parse(
			execFileSync(
				'npm',
				['pack', '--dry-run', '--json', '--ignore-scripts'],
				{ encoding: 'utf8' },
			),
		);
		const packages = Array.isArray(packResult)
			? packResult
			: Object.values(packResult);
		expect(packages).toHaveLength(1);
		const [packed] = packages;
		const files = packed.files.map(({ path }) => path);
		expect(files).toContain('examples/catalog.json');
		for (const example of catalog.examples) {
			const path = resolve('demo', example.behaviorPath);
			expect(pkg.files).toContain(path.slice(resolve('.').length + 1));
			expect(files).toContain(path.slice(resolve('.').length + 1));
		}
		for (const asset of catalog.assets)
			expect(files).toContain(asset.output);
		expect(
			files.some((file) =>
				/(?:example|description|registration)\.html$|example\.json$|examples\/index\.json$/.test(
					file,
				),
			),
		).toBe(false);
	});

	it('stages the public site and module closure in an isolated copy only', async () => {
		const { buildPages } = await import('../scripts/build-pages.js');
		const catalog = await json('examples/catalog.json');
		const fixture = resolve(`.pages-fixture-${process.pid}`);
		const files = new Set([
			'README.md',
			'LICENSE',
			'package.json',
			...catalog.publicFiles,
			'examples/catalog.json',
			'examples/index.json',
		]);
		for (const entry of await readdir('demo'))
			if (/\.(html|css|js)$/.test(entry)) files.add(`demo/${entry}`);
		for (const example of catalog.examples)
			files.add(
				resolve('demo', example.behaviorPath).slice(
					resolve('.').length + 1,
				),
			);
		for (const asset of catalog.assets) files.add(asset.output);
		try {
			for (const file of files) {
				await mkdir(dirname(resolve(fixture, file)), {
					recursive: true,
				});
				await cp(file, resolve(fixture, file));
			}
			await buildPages({ cwd: fixture });
			for (const file of [
				...catalog.publicFiles,
				...catalog.assets.map(({ output }) => output),
			])
				expect(
					await readFile(resolve(fixture, '_site', file), 'utf8'),
				).toBe(await readFile(file, 'utf8'));
			expect(await readdir(resolve(fixture, '_site'))).not.toContain(
				'node_modules',
			);
			expect(
				await readdir(resolve(fixture, '_site/examples')),
			).not.toContain('index.json');
			for (const example of catalog.examples) {
				const source = resolve('demo', example.behaviorPath).slice(
					resolve('.').length + 1,
				);
				expect(
					await readFile(resolve(fixture, '_site', source), 'utf8'),
				).toBe(await readFile(source, 'utf8'));
			}
		} finally {
			await rm(fixture, { recursive: true, force: true });
		}
	});
});
