# Deployments

| Branch       | Deploys to                         | Database                | Cron triggers |
| ------------ | ---------------------------------- | ----------------------- | ------------- |
| `main`       | `better-events` (production)       | `better_events`         | yes           |
| `preview/**` | `better-events-preview`            | `better_events_preview` | none          |
| any other    | nowhere                            |                         |               |

`.github/workflows/deploy.yml` does this. Both jobs are skipped until you
finish the setup below. All `preview/**` branches share one preview Worker and
database, so the last push wins.

## Which config file does what

- `cloudflare.config.ts` configures `npm run dev`, `npm run build` and
  deployments, through the Cloudflare Vite plugin and `cf`. Change Worker
  settings here. `--mode preview` selects the preview Worker; observability and
  compatibility settings are shared with production.
- `wrangler.jsonc` is only read by `wrangler` commands: `npm run cf-typegen`
  and the `db:migrate` scripts. `wrangler deploy` ignores
  `cloudflare.config.ts`, so don't deploy with it.

## Preview safety

A preview build stops if `PREVIEW_D1_DATABASE_ID` is missing, malformed or
equal to `PRODUCTION_D1_DATABASE_ID`. The workflow then checks that the id
belongs to a database named `better_events_preview` before it migrates or
deploys.

## Setup

1. Create the preview database: `npx wrangler d1 create better_events_preview`.
   Do not add the binding it offers to `wrangler.jsonc`.
2. Find both database ids with `npx cf d1 list`.
3. In GitHub, create the environments `production` and `preview` (Settings >
   Environments). Limit their deployment branches to `main` and `preview/**`.
4. Add to each environment:
   - secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Limit each
     token to this account, with permission to edit Workers scripts and D1.
   - variables `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_GOOGLE_MAPS_API_KEY` and
     `VITE_GOOGLE_MAPS_MAP_ID`. They end up in the browser, so they are not
     secret. Use a Clerk development instance for previews.
5. Add the repository variables `PRODUCTION_D1_DATABASE_ID` and
   `PREVIEW_D1_DATABASE_ID`.
6. Set the preview Worker's secret:
   `npx wrangler secret put CLERK_SECRET_KEY --name better-events-preview`.
   Leave the Discord and Pokedata secrets out of previews.
7. In the Cloudflare dashboard, open the `better-events` Worker > Settings >
   Build > Branch control and clear **Enable Preview Builds**. Cloudflare then
   stops building every branch.
8. Plain-text variables set only in the dashboard are removed by a deployment.
   Move any you need to `cloudflare.config.ts` first. Secrets are kept.
9. Set the repository variable `PREVIEW_DEPLOY_ENABLED` to `true` and push a
   `preview/` branch.
10. To deploy production from GitHub, disconnect the repository under Settings
    > Build in Cloudflare, so `main` is not deployed twice. Then set
    `PRODUCTION_DEPLOY_ENABLED` to `true`.

Production migrations stay manual: run `npm run db:migrate:remote` before
merging a change that needs one. Preview migrations run on every deployment.
