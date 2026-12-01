# Provider handler development

- Every module in `providers/<provider>/targets/<target>.py` must have a
  matching live test at `tests/providers/<provider>/test_<target>.py`.
- Define each test's real public URL in `tests/live_urls.py`; test modules must
  import that constant instead of constructing or inventing URLs locally.
- URL matching rules belong in `packages/contracts/src/provider-targets.json`;
  do not duplicate host or path rules in Python provider modules.
- Provider-specific response fields belong in the shared schema declared by
  `packages/contracts/src/provider-data.ts`. After changing extracted fields,
  run `bun run sync:provider-data-contract`; Python response validation and
  TypeScript response types both consume that contract.
- A live target test must call the application with its predefined URL and the
  provider and target selected by the API server, then verify the shared
  response contract and target-specific response fields.
- When adding a provider or target, add its rule and live URL before
  implementing its Python target handler. Run the test first and keep it marked
  as an expected failure only when the failure is intentional and documented
  with `pytest.mark.xfail(strict=True, reason="...")`.
- After the handler exists, remove the expected-failure marker once the test
  passes.
- Mark every test that reaches a real provider with `@pytest.mark.live`. The
  default `uv run --extra test pytest` run deselects `live` tests, so the
  pre-push hook and CI never use the external network.
- Do not add response fixtures or fixture-based tests. Run the live suite with
  `bun run test:live` (or `uv run --extra test pytest -m live`) when you change
  a provider handler.
- Use Ruff for Python linting and formatting. The repository's top-level
  pre-commit hook safely auto-fixes staged Python files with `ruff check --fix`
  and `ruff format`, then stages those fixes. The top-level pre-push hook runs
  Ruff checks and the offline test suite. Do not enable unsafe fixes
  automatically or install app-local Git hooks.
