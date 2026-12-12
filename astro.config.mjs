// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

/** The public address. While empty, canonical links and the picture of shared links are left out. */
const SITE_URL = '';

/**
 * The style sheet of UI parts, at /muestra. It exists only while developing: it is never built.
 * @type {import('astro').AstroIntegration}
 */
const styleSheetPage = {
	name: 'style-sheet-page',
	hooks: {
		'astro:config:setup': ({ command, injectRoute }) => {
			if (command === 'dev') injectRoute({ pattern: '/muestra', entrypoint: './src/dev/Muestra.astro' });
		},
	},
};

// https://astro.build/config
export default defineConfig({
	site: SITE_URL || undefined,
	integrations: [styleSheetPage],
	// /fundamentos is served from fundamentos.html, so links never go through a redirect
	trailingSlash: 'never',
	build: { format: 'file' },
	// a page starts loading when its link is pointed at or touched
	prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
	// downloaded at build time and served from our own domain, with size-matched fallbacks
	fonts: [
		{
			provider: fontProviders.fontsource(),
			name: 'Barlow',
			cssVariable: '--font-title',
			weights: [600, 700],
			styles: ['normal'],
			subsets: ['latin'],
			fallbacks: ['sans-serif'],
		},
		{
			provider: fontProviders.fontsource(),
			name: 'IBM Plex Sans',
			cssVariable: '--font-text',
			weights: [400, 600],
			styles: ['normal'],
			subsets: ['latin'],
			fallbacks: ['sans-serif'],
		},
		{
			provider: fontProviders.fontsource(),
			name: 'JetBrains Mono',
			cssVariable: '--font-data',
			weights: [400, 700],
			styles: ['normal'],
			subsets: ['latin'],
			fallbacks: ['monospace'],
		},
	],
});
