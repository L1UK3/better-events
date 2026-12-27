# Better Events

[![Tanstack Start](https://img.shields.io/badge/Tanstack_Start-000000?logo=tanstack&logoColor=white)](https://tanstack.com/start)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-000000?logo=drizzle&logoColor=white)](https://orm.drizzle.team/)
[![Clerk](https://img.shields.io/badge/Clerk-000000?logo=clerk&logoColor=white)](https://clerk.com/docs/tanstack-react-start/getting-started/quickstart)
[![Biome](https://img.shields.io/badge/Biome-000000?logo=biome&logoColor=white)](https://biomejs.dev/)

better-events manages league schedules, player standings, and venue directories across the UK. The platform provides event calendars, Championship Point leaderboards, and administrative tools for tournament organizers.

## Stack

- [TanStack Start](https://tanstack.com/start) (React 19, file-based routing, server functions)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) with a [D1](https://developers.cloudflare.com/d1/) database
- [Drizzle ORM](https://orm.drizzle.team/) for the schema, queries and migrations
- [Clerk](https://clerk.com/docs/tanstack-react-start/getting-started/quickstart) for authentication
- [Tailwind CSS](https://tailwindcss.com/) and [Biome](https://biomejs.dev/)

## Getting started

The quickest route is the dev container (`.devcontainer/`), which installs dependencies, generates the Worker types, creates `.env.local` and applies the local database migrations.

To set up manually:

```bash
npm ci
cp .env.example .env.local      # then add your Clerk keys
npm run cf-typegen              # generates worker-configuration.d.ts (not committed)
npm run db:migrate:local        # creates the local D1 database
npm run db:seed:local           # loads sample leagues, events and players relative to today
npm run dev                     # http://localhost:3000
```

`.env.local` needs `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from the [Clerk dashboard](https://dashboard.clerk.com).

### Secrets in the dev container

**GitHub Codespaces:** add your keys once as [Codespaces secrets](https://github.com/settings/codespaces) and give this repository access to them. GitHub stores them encrypted and passes them to every new or rebuilt codespace, where `scripts/write-env-local.ts` writes them to the git-ignored `.env.local`. The names are those in `.env.example`, and GitHub suggests them under **New with options**. After you change a secret, restart the codespace; if `.env.local` already exists it is kept, so delete it and run `npx tsx scripts/write-env-local.ts` to refresh it.

**Local dev container:** fill in `.env.local` once. It lives in the project folder on your machine, not in the container, so a rebuild keeps it. If you chose **Clone Repository in Container Volume**, it lasts as long as that volume. The file is plain text, so keep it out of backups you share.

Never commit a real key. Use a Clerk development instance, not the production one.

## Scripts

| Script                      | What it does                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run dev`               | Starts the app in the local Workers runtime on port 3000                                                 |
| `npm run build`             | Builds the client and Worker bundles                                                                     |
| `npm run preview`           | Serves the production build locally                                                                      |
| `npm run check`             | Biome lint and format check                                                                              |
| `npm run typecheck`         | TypeScript type-check                                                                                    |
| `npm run a11y`              | Builds the app and runs axe accessibility checks on every public page (see below)                        |
| `npm run e2e:location`      | Checks the localised schedule in a browser with spoofed locations                                        |
| `npm run deploy`            | Builds and deploys to Cloudflare                                                                         |
| `npm run db:generate`       | Generates a SQL migration from `src/db/schema.ts`                                                        |
| `npm run db:migrate:local`  | Applies migrations to the local D1 database                                                              |
| `npm run db:migrate:remote` | Applies migrations to the production D1 database                                                         |
| `npm run db:seed:local`     | Seeds the local D1 database with sample leagues, recurring/one-off events relative to today, and players |
| `npm run db:seed`           | Generates `.seed/seed.sql` with sample dates relative to today without applying                          |
| `npm run db:logos:local`    | Fills missing league logos in local D1 from registration-site favicons                                   |
| `npm run db:colours:local`  | Fills missing league colours in local D1 from the most prominent colour of each logo                     |
| `npm run db:studio`         | Opens Drizzle Studio on the local database                                                               |
| `npm run cf-typegen`        | Regenerates `worker-configuration.d.ts`                                                                  |

## Accessibility checks

`npm run a11y` builds the app, serves it with `vite preview` on a local D1 and scans `/`, `/schedule`, `/events`, `/leagues` and `/rankings` with axe-core (WCAG 2.0, 2.1 and 2.2 A and AA) in the dark and light themes. It needs a Chromium: run `npx playwright install chromium` once, or set `A11Y_CHROMIUM_PATH`.

It needs no real secrets: it creates a git-ignored `.dev.vars` with dummy Clerk keys if you have none, and never overwrites an existing one. CI runs it on every pull request.

The check fails on any violation that is not in `e2e/a11y/allowlist.ts`. Each entry there names a route and an axe rule, a reason and the issue that will fix it. Delete the entry when the fix lands; the check warns about entries that no longer match anything.

## Location and the localised schedule

With the visitor's agreement, the schedule hides events that are too far away. Their location is rounded to about 1 km and kept in `localStorage`, not in a cookie: browsers send cookies with every request, and the location must never reach the server. All distances are worked out in the browser. The answer to the prompt expires after 30 days, whether it was yes or no. If you change `src/features/location/locationStore.ts`, keep the wording in `LocationConsent.tsx` accurate.

`npm run e2e:location` tests this against `vite dev` on a seeded local D1, with spoofed locations in Cardiff and Swansea. Like the accessibility checks, it needs a Chromium but no real secrets.

## Project layout

```
src/
  routes/        File-based routes (pages and layouts)
  features/      Feature code; *.functions.ts files hold server functions
  db/            Drizzle schema and the D1 client (server-only)
  components/    Shared UI
  lib/           Shared helpers
migrations/      SQL migrations generated by Drizzle, applied by Wrangler
deprecated/      The previous app, kept for reference while it is ported
```

## Database changes

1. Edit `src/db/schema.ts`.
2. Run `npm run db:generate` to create the migration in `migrations/`.
3. Run `npm run db:migrate:local` and test.
4. Run `npm run db:migrate:remote` when deploying.

Database access goes through server functions (`createServerFn`), which import the client from `src/db/client.server.ts`. Never import that file from client code.

## Deploying

```bash
npx wrangler login
npm run db:migrate:remote
npm run deploy
```

Set production secrets once with `npx wrangler secret put CLERK_SECRET_KEY`. Worker settings live in `cloudflare.config.ts`. When you change its bindings, change them in `wrangler.jsonc` too and run `npm run cf-typegen`.

Pushes to `main` and `preview/**` can deploy from GitHub Actions. See [docs/deployments.md](docs/deployments.md).
