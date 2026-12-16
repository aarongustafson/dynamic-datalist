import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { exampleFixture } from './example-fixture.js';
import { buildExamples } from '../scripts/build-examples.js';

const read = (path) => readFileSync(resolve(path), 'utf8');

describe('shared demo surface contracts', () => {
	it('keeps supporting prose on reading surfaces without unsafe state colors', () => {
		const css = read('demo/styles.css');
		expect(css).not.toMatch(
			/GrayText|ActiveText|SelectedItem|Highlight|AccentColor/,
		);
		expect(css).not.toMatch(/opacity:\s*0\.8/);
		expect(css).not.toMatch(/:focus-visible\s*\{/);
		expect(read('demo/demo-shell.css')).toMatch(/box-sizing:\s*border-box/);
	});

	describe('retained release automation', () => {
		it('keeps the staged version helper and push-with-tags scripts intact', () => {
			const pkg = JSON.parse(read('package.json'));
			expect(pkg.scripts.version).toBe(
				'node scripts/update-demo-versions.js && npm run examples:build -- --stage && git add examples/esm-example/registration.html',
			);
			expect(pkg.scripts.postversion).toBe('git push --follow-tags');
			expect(read('demo/esm.html')).toContain(
				`dynamic-datalist@${pkg.version}/dynamic-datalist.js`,
			);
		});

		it('updates prerelease/build CDN pins and stages every output without making a release', async () => {
			const fixture = await exampleFixture();
			try {
				const pkg = JSON.parse(read('package.json'));
				pkg.version = '9.8.7-beta.2+build.4';
				writeFileSync(
					resolve(fixture, 'package.json'),
					JSON.stringify(pkg),
				);
				expect(
					spawnSync('git', ['init', '--quiet'], { cwd: fixture })
						.status,
				).toBe(0);
				const result = spawnSync('sh', ['-c', pkg.scripts.version], {
					cwd: fixture,
					encoding: 'utf8',
				});
				expect(result.status, result.stderr).toBe(0);
				for (const file of [
					'demo/esm.html',
					'examples/esm-example/registration.html',
				])
					expect(
						readFileSync(resolve(fixture, file), 'utf8'),
					).toContain(
						`dynamic-datalist@${pkg.version}/dynamic-datalist.js`,
					);
				const outputs = await buildExamples({
					cwd: fixture,
					write: false,
				});
				const staged = spawnSync(
					'git',
					['diff', '--cached', '--name-only'],
					{
						cwd: fixture,
						encoding: 'utf8',
					},
				)
					.stdout.trim()
					.split('\n');
				expect(staged.sort()).toEqual(
					[
						...outputs.keys(),
						'examples/esm-example/registration.html',
					].sort(),
				);
				expect(
					JSON.parse(
						readFileSync(
							resolve(fixture, 'examples/catalog.json'),
							'utf8',
						),
					).component.version,
				).toBe(pkg.version);
				expect(
					spawnSync('git', ['tag'], {
						cwd: fixture,
						encoding: 'utf8',
					}).stdout,
				).toBe('');
				expect(read('package.json')).not.toContain('9.8.7');
			} finally {
				rmSync(fixture, { recursive: true, force: true });
			}
		});
	});

	for (const name of ['index', 'esm', 'unpkg']) {
		it(`${name} gives every code/live example a unique linkable block`, () => {
			const template = document.createElement('template');
			template.innerHTML = read(`demo/${name}.html`);
			const examples =
				template.content.querySelectorAll('.code-demo-pair');
			expect(examples.length).toBeGreaterThan(0);
			const ids = [...template.content.querySelectorAll('[id]')].map(
				(element) => element.id,
			);
			for (const example of examples) {
				const block = example.closest('[id]');
				expect(block?.id, 'Example block needs an anchor').toBeTruthy();
				expect(block.matches('section, .demo-section')).toBe(true);
				expect(block.querySelector('h2, h3')).not.toBeNull();
				expect(ids.filter((id) => id === block.id)).toHaveLength(1);
				expect(template.content.getElementById(block.id)).toBe(block);
			}
		});

		it(`${name} retains code/live layout, native fallback, and shared credit`, () => {
			const html = read(`demo/${name}.html`);
			expect(html).toContain('class="code-demo-pair"');
			expect(html).toContain('<footer>');
			expect(html).toContain('Aaron Gustafson');
			expect(html).toContain('<noscript');
			expect(html).toContain('<datalist');
		});
	}

	it('renders fetched options and errors as text, not markup', () => {
		expect(read('demo/index.html')).not.toContain('log.innerHTML');
	});
});
