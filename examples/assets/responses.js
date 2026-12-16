export const mockResponses = {
	'/api/demo': (query) => {
		query ||= 'Popular';
		return {
			options: [
				`${query} - Option 1`,
				`${query} - Option 2`,
				`${query} - Option 3`,
				`${query} Result A`,
				`${query} Result B`,
			],
		};
	},
	'/api/search': (query) => ({
		options: [
			`${query} - Result 1`,
			`${query} - Result 2`,
			`${query} - Result 3`,
			`${query} - Option A`,
			`${query} - Option B`,
		],
	}),
	'/api/bootstrap': () => ({
		options: ['Popular option', 'Featured option', 'Recently used option'],
	}),
	'/api/lookup': (query) => ({
		options: [
			`Lookup: ${query} (Item 1)`,
			`Lookup: ${query} (Item 2)`,
			`Lookup: ${query} (Item 3)`,
		],
	}),
	'/api/terms': (query) => ({
		options: [
			`Term: ${query} (Definition 1)`,
			`Term: ${query} (Definition 2)`,
			`Term: ${query} (Synonym)`,
		],
	}),
	'/api/cities': (query) => ({
		options: [
			`${query}ville`,
			`${query} City`,
			`New ${query}`,
			`${query} Heights`,
			`${query}burg`,
		],
	}),
	'/api/products': (query) => ({
		options: [
			`${query} - Premium Edition`,
			`${query} - Standard Version`,
			`${query} - Deluxe Package`,
			`${query} Pro`,
			`${query} Starter Kit`,
		],
	}),
	'/api/users': (query) => {
		const normalizedQuery = query.replace(/^@+/, '') || 'user';
		return {
			options: [
				`@${normalizedQuery}user`,
				`@${normalizedQuery}_dev`,
				`@${normalizedQuery}admin`,
				`@the_${normalizedQuery}`,
				`@${normalizedQuery}123`,
			],
		};
	},
	'/api/addresses': (query) => ({
		options: [
			`${query} Main Street, Anytown, USA`,
			`${query} Oak Avenue, Springfield, USA`,
			`${query} Park Boulevard, Riverside, USA`,
			`${query} Elm Drive, Lakeside, USA`,
			`${query} Maple Lane, Hilltown, USA`,
		],
	}),
};
