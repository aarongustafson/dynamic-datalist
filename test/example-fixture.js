import { randomUUID } from 'node:crypto';
import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

export async function exampleFixture() {
	const cwd = resolve(`.example-fixture-${randomUUID()}`);
	try {
		for (const file of [
			'package.json',
			'.prettierrc',
			'README.md',
			'LICENSE',
			'index.js',
			'define.js',
			'dynamic-datalist.js',
			'custom-elements.json',
			'examples',
			'scripts/build-examples.js',
			'scripts/build-pages.js',
			'scripts/update-demo-versions.js',
			...[
				'index.html',
				'esm.html',
				'unpkg.html',
				'styles.css',
				'demo-shell.css',
				'code-examples.js',
				'example-behaviors.js',
			].map((name) => `demo/${name}`),
		]) {
			await mkdir(dirname(resolve(cwd, file)), { recursive: true });
			await cp(file, resolve(cwd, file), { recursive: true });
		}
		return cwd;
	} catch (error) {
		await rm(cwd, { recursive: true, force: true });
		throw error;
	}
}
