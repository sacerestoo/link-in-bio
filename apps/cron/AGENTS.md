# apps/cron

- A plain Cloudflare Worker: `src/index.ts` exports `scheduled`; jobs live in
  `src/jobs.ts`. The weekly schedule is `triggers.crons` in `wrangler.jsonc`:
  `0 7 * * SUN` (07:00 UTC Sunday, 16:00 Asia/Seoul).
- The custom-domain cleanup job uses the stored Creem entitlement. Give it
  `CRON__CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID` and
  `CRON__CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN` to enable it. Use a scoped
  production token in `prd`; never give a test run production write access.
- Store settings with the `CRON__` prefix in Doppler: `foundly/dev` for local
  runs and `foundly/prd` for Deploy. There is no staging Cron Worker.
- Keep `CRON__CRON_DRY_RUN=true` in `dev`. For tests that need database or
  Cloudflare writes, use disposable data and mocked provider requests.
- May import `@foundly/db`; never imports `apps/web`.
- Test a run locally: `vp build`, then
  `bunx wrangler dev --config dist/foundly_cron/wrangler.json --test-scheduled`
  and request `/cdn-cgi/handler/scheduled?cron=0+7+*+*+SUN`.
