const mounts = [];
const root0 = document
	.getElementById('basic-get')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root0) {
	mounts.push(
		import('../examples/basic-get/behavior.js')
			.then(({ mount: mount0 }) => {
				if (root0.isConnected) mount0(root0);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'basic-get',
					error,
				),
			),
	);
}
const root1 = document
	.getElementById('bootstrap')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root1) {
	mounts.push(
		import('../examples/bootstrap/behavior.js')
			.then(({ mount: mount1 }) => {
				if (root1.isConnected) mount1(root1);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'bootstrap',
					error,
				),
			),
	);
}
const root2 = document
	.getElementById('post-request')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root2) {
	mounts.push(
		import('../examples/post-request/behavior.js')
			.then(({ mount: mount2 }) => {
				if (root2.isConnected) mount2(root2);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'post-request',
					error,
				),
			),
	);
}
const root3 = document
	.getElementById('custom-key')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root3) {
	mounts.push(
		import('../examples/custom-key/behavior.js')
			.then(({ mount: mount3 }) => {
				if (root3.isConnected) mount3(root3);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'custom-key',
					error,
				),
			),
	);
}
const root4 = document
	.getElementById('existing-datalist')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root4) {
	mounts.push(
		import('../examples/existing-datalist/behavior.js')
			.then(({ mount: mount4 }) => {
				if (root4.isConnected) mount4(root4);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'existing-datalist',
					error,
				),
			),
	);
}
const root5 = document
	.getElementById('product-search-example')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root5) {
	mounts.push(
		import('../examples/product-search-example/behavior.js')
			.then(({ mount: mount5 }) => {
				if (root5.isConnected) mount5(root5);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'product-search-example',
					error,
				),
			),
	);
}
const root6 = document
	.getElementById('user-mentions')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root6) {
	mounts.push(
		import('../examples/user-mentions/behavior.js')
			.then(({ mount: mount6 }) => {
				if (root6.isConnected) mount6(root6);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'user-mentions',
					error,
				),
			),
	);
}
const root7 = document
	.getElementById('address-autocomplete')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root7) {
	mounts.push(
		import('../examples/address-autocomplete/behavior.js')
			.then(({ mount: mount7 }) => {
				if (root7.isConnected) mount7(root7);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'address-autocomplete',
					error,
				),
			),
	);
}
const root8 = document
	.getElementById('event-handling')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root8) {
	mounts.push(
		import('../examples/event-handling/behavior.js')
			.then(({ mount: mount8 }) => {
				if (root8.isConnected) mount8(root8);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'event-handling',
					error,
				),
			),
	);
}
const root9 = document
	.getElementById('loading-errors')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root9) {
	mounts.push(
		import('../examples/loading-errors/behavior.js')
			.then(({ mount: mount9 }) => {
				if (root9.isConnected) mount9(root9);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'loading-errors',
					error,
				),
			),
	);
}
const root10 = document
	.getElementById('esm-example')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root10) {
	mounts.push(
		import('../examples/esm-example/behavior.js')
			.then(({ mount: mount10 }) => {
				if (root10.isConnected) mount10(root10);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'esm-example',
					error,
				),
			),
	);
}
const root11 = document
	.getElementById('unpkg-example')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root11) {
	mounts.push(
		import('../examples/unpkg-example/behavior.js')
			.then(({ mount: mount11 }) => {
				if (root11.isConnected) mount11(root11);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'unpkg-example',
					error,
				),
			),
	);
}
await Promise.all(mounts);
