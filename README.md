## Doppler environment settings

The `foundly` Doppler project uses `dev`, `stg`, and `prd`. Import development
values from the relevant `.env.local` files into `dev`. An `.env.production`
file describes a production-mode build; only import it into `stg` or `prd` after
confirming which environment its values belong to. Do not copy production
credentials into staging. In `stg`, use Doppler cross-config references for
approved public settings and identifiers (e.g. the R2 public URL and Creem
product IDs). Set separate Better Auth values and use staging Hyperdrive for the
database. Use sandbox credentials for any staging integration that requires
write access. Deploy the staging Token Manager before the staging Server; it
must not use the production Worker.

Scope keys by app: `WEB__`, `SERVER__`, `TOKEN_MANAGER__`, `CRON__`, and
`SCRAPPER__`. Use `ROOT__` for Neon Local and other root-level development
variables. Live Visitors uses Wrangler bindings and currently has no dotenv keys
to import. Keep real values out of Git.

After authenticating, run `doppler setup --project foundly --config dev` from
the repository root. Use `bun run db:local:doppler` and `bun run dev:doppler`;
Cron and Scrapper can also use `bun run dev:cron:doppler` and
`bun run dev:scrapper:doppler`. Existing local commands remain available while
transitioning.

The Cloudflare production workflow defaults to Doppler; the legacy GitHub
settings option is retained for rollback. The GitHub `production` environment
must be restricted to `main` and hold a read-only `foundly/prd` Service Token as
`DOPPLER_TOKEN`. Do not give staging that token. Scrapper production is a
separate Vercel configuration; only its own settings should go there.

## Sentry releases and code links

Cloudflare Web, Server, and Cron use `foundly-<app>@<commit SHA>` for runtime
events. Deploy builds upload private source maps to Sentry with Debug IDs, then
remove maps and reject any leftover map references before uploading to
Cloudflare. Wrangler's own source map upload is disabled. After each successful
Worker deployment, record the release against the exact `sacerestoo/link-in-bio`
commit and tag the deployment as production.

Scrapper runs on Vercel and uses `foundly-scrapper@<VERCEL_GIT_COMMIT_SHA>`
unless `SENTRY_RELEASE` is set. It produces no JavaScript source maps. The
production workflow verifies the Git-triggered Vercel deploy responds with that
exact release before registering the Scrapper release in Sentry. Its
authenticated probe emits one tagged log and never invokes any provider.

Use GitHub code mappings for each Sentry project to link displayed stack frames
to repository paths. This is separate from symbolication via Debug IDs. Verify
the links from a real event after deployment; never publish maps to validate
those links.

### 스테이징 배포와 릴리스 PR

- 원격 `dev`의 변경을 스테이징에 배포하며, `main`과 운영 배포 설정은 별개입니다.
- 자동화를 켜기 전에 저장소 변수 `FOUNDLY_AUTO_RELEASE_PR`과
  `FOUNDLY_STAGING_DEPLOY`의 요건을 각각 확인합니다. 두 변수는 별도로 켭니다.
- PR 자동화에는 Actions의 PR 생성 허용이 필요합니다. 생성기는 `dev → main` PR을
  하나만 사용하고, 자동 생성 영역 바깥의 수동 검증 기록은 바꾸지 않습니다. 자동
  승인을 수행하지 않습니다.
- 배포 자동화에는 GitHub `staging` 환경의 `DOPPLER_TOKEN`(Doppler `foundly/stg`
  읽기 전용), `CLOUDFLARE_ACCOUNT_ID` 변수, `CLOUDFLARE_API_TOKEN`(스테이징
  Worker에만 접근)이 필요합니다. Doppler의 `ROOT__STAGING_DATABASE_URL`은
  스테이징 스키마를 관리할 수 있는 전용 역할을 가리켜야 합니다. 운영 DB 또는
  운영 배포 토큰을 사용하지 않습니다.
- 스테이징 PR은 자동화가 준비되기 전에도 직접 열 수 있습니다. 운영 머지는 배포된
  커밋과 수동 검증이 일치하는지 확인한 후 진행합니다.
