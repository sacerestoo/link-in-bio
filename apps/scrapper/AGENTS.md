# Provider handler development

- Every module in `providers/<provider>/targets/<target>.py` must have a
  matching live test at `tests/providers/<provider>/test_<target>.py`.
- Define each test's real public URL in `tests/live_urls.py`; test modules must
  import that constant instead of constructing or inventing URLs locally.
- Each provider definition in `packages/contracts/src/providers/<provider>.ts`
  owns its URL rules and `provider_data` schema. Do not duplicate host or path
  rules in Python provider modules.
- `packages/contracts/src/providers/index.ts` lists the provider definitions and
  derives `ProviderId` from that list. After changing extracted fields, run
  `bun run sync:provider-data-contract`; Python response validation and
  TypeScript response types consume those definitions.
- A live target test must call the application with its predefined URL and the
  provider and target selected by the API server, then verify the shared
  response contract and target-specific response fields.
- When adding a provider or target, update its TypeScript definition and live
  URL before implementing its Python target handler. Register new providers in
  `providers/index.ts`. Run the test first and keep it marked as an expected
  failure only when the failure is intentional and documented with
  `pytest.mark.xfail(strict=True, reason="...")`.
- After the handler exists, remove the expected-failure marker once the test
  passes.
- Mark every test that reaches a real provider with `@pytest.mark.live`. The
  default `uv run --extra test pytest` run deselects `live` tests, so the
  pre-push hook and CI never use the external network.
- Do not add response fixtures or fixture-based tests. Run the live suite with
  `bun run test:live` (which injects credentials from Doppler) when you change a
  provider handler.
- Use Ruff for Python linting and formatting. The repository's top-level
  pre-commit hook safely auto-fixes staged Python files with `ruff check --fix`
  and `ruff format`, then stages those fixes. The top-level pre-push hook runs
  Ruff lint and format checks. Do not enable unsafe fixes automatically or
  install app-local Git hooks.
