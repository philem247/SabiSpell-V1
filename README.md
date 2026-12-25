# SabiSpell

SabiSpell is a gamified, adaptive spelling Progressive Web App for anyone who wants to spell and learn words better. It levels every player by skill rather than by school class, and adds cultural word collections such as Yoruba.

**Yoruba is on hold** in the web app: the synthesised pronunciations are not good enough, so it returns once a native speaker has recorded the words (`YORUBA_ON_HOLD` in `web/src/config.ts`).

## Status

SabiSpell is moving from a hackathon MVP to a full product. The plan and roadmap are in [docs/PRODUCT.md](docs/PRODUCT.md).

- `web/` is the new app (Vite + React). It currently contains the tested logic layer and a placeholder shell.
- The MVP (Expo) still lives at the repository root until the new app reaches parity.

## Features

- **Adaptive engine:** an ELO-style Skill Rating (SSR) places each player and picks words near their level.
- **Collections:** choose what to practise. Classic English vocabulary today, Yoruba coming soon, with Igbo, Hausa, exam and topic collections planned.
- **Progression:** XP titles from Recruit to VC's List, coins, energy, daily streaks and graduation certificates.
- **Arena (planned):** play SabiBot, scaled to your skill, or a real player.
- **SabiSpell Pro (planned):** a subscription for unlimited energy and all collections.

## Tech stack

- **New app (`web/`):** Vite, React, TypeScript, Tailwind CSS, Zustand, vite-plugin-pwa, Vitest.
- **Planned:** Supabase (auth, database, realtime) and Paystack (payments).
- **MVP (repository root):** Expo / React Native Web.

## Getting started

```bash
cd web
npm install
npm run dev      # start the dev server
npm test         # run the logic tests
npm run build    # production build (PWA output in web/dist)
```

## Deploy

The web app is a static site. Build it and publish the output folder:

```bash
cd web
npm run build    # outputs web/dist
```

Host `web/dist` on any static host. Vercel is the planned target (root directory `web`, output directory `dist`, and a rewrite of all routes to `/index.html` once routing is added). The PWA needs HTTPS to be installable. No hosting is set up yet.

## Documentation

- [Product requirements and roadmap](docs/PRODUCT.md)
- [Design spec](docs/superpowers/specs/2026-11-12-full-product-design.md)
- [Phase 1 visual refresh spec](docs/superpowers/specs/2026-11-13-phase-1-visual-refresh-design.md)
- [Phase 1 UI addendum (design, accessibility and economy rules)](docs/superpowers/specs/2026-11-13-phase-1-ui-addendum.md)
- [Phase 0 plan](docs/superpowers/plans/2026-11-12-phase-0-foundation.md)
- [Phase 1c-A plan (foundation)](docs/superpowers/plans/2026-11-13-phase-1c-a-foundation.md)
- [Phase 1c-B plan (spelling round)](docs/superpowers/plans/2026-11-13-phase-1c-b-spelling-round.md)
- [Archived MVP docs](docs/archive/)

The web app (`web/`) deploys to Vercel with `web/vercel.json`, which rewrites every route to `/index.html` so client-side routes survive a reload. Set the Vercel project root directory to `web`.

## Credits

- **YarnGPT:** the Yoruba word audio is synthesised with [YarnGPT's](https://yarngpt.ai) Yoruba voice model.

## License

MIT. See [LICENSE](LICENSE).
