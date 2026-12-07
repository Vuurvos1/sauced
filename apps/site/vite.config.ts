import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
	plugins: [
		sveltekit({
			// Consult https://kit.svelte.dev/docs/integrations#preprocessors
			// for more information about preprocessors
			preprocess: vitePreprocess(),
			compilerOptions: { experimental: { async: true } },
			inspector: { showToggleButton: 'always' },
			adapter: adapter(),
			experimental: { remoteFunctions: true }
		})
	],
	resolve: {
		// postgres 4 has a build for workerd that imports cloudflare:sockets, which Node
		// cannot load, and Node is what runs the tests and the build's route analysis.
		// Its Node build runs on Workers too, over nodejs_compat, as v3's always did.
		alias: { postgres: fileURLToPath(import.meta.resolve('postgres')) }
	},
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
