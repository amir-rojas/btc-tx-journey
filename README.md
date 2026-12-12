# TX Terminal

A Spanish-language site that follows a Bitcoin transaction from the signature to its confirmations, as an isometric machine that moves with the scroll. Built with Astro and plain TypeScript, with no runtime dependencies.

## Commands

| Command | What it does |
| :-- | :-- |
| `pnpm install` | Installs the dependencies |
| `pnpm dev` | Development server at `localhost:4321` (the UI parts are at `/muestra`) |
| `pnpm build` | Builds the site into `dist/` |
| `pnpm astro check` | Checks the types |
| `node src/figures/journey/build.mjs` | Draws the machines again. Run it after changing `model.mjs` or `build.mjs`, and commit `out/` |
| `node src/lib/keys.test.mjs` | Checks the key derivation against known addresses |

Set `SITE_URL` in `astro.config.mjs` to the public address. While it is empty, canonical links and the picture of shared links are left out.

## Where things are

| Path | Contents |
| :-- | :-- |
| `src/pages/` | `/`, `/fundamentos`, `/ethereum` and the 404 page |
| `src/data/` | All the copy and the settings of the journey. `timeline.ts` sets how much scroll each step takes |
| `src/components/ui/` | Shared parts: buttons, panels, screens, choices |
| `src/styles/` | Design tokens and base styles |
| `src/figures/journey/` | The drawing: `model.mjs` has the facts, `build.mjs` the geometry, `out/` the result |
| `src/scripts/txJourneySim.ts` | Plays the journey: playhead, camera and machines |
| `src/lib/keys.mjs` | Derives the example keys at build time |

## How the journey moves

- The scroll only says how far to go. The playhead gets there at its own speed, and cuts to the destination when the scroll is far ahead (`TOP_SPEED` and `CUT_BEYOND` in `txJourneySim.ts`).
- The camera moves the whole drawing with one CSS transform. Don't animate `viewBox`: it lays out thousands of shapes on every frame.
- With reduced motion, every step shows its state without animation.

Pushing to `main` deploys to Cloudflare (`wrangler.jsonc`).
