# Live tests

Live tests carry `@pytest.mark.live` and reach real provider sites, so the
default `uv run --extra test pytest` run (used by the pre-push hook and CI)
deselects them. Run them with `bun run test:live` from `apps/scrapper`, or
`uv run --extra test pytest -m live`. Pytest loads the repository root
`.env.local` before collecting tests, so updated values are picked up on each
new run.

Each implemented provider target must have a real public URL in
`tests/live_urls.py` and a matching test module under
`tests/providers/<provider>/`. Tests call the application with that URL and the
provider and target selected by the API server, then validate the shared
response and target-specific fields. The live suite covers CHZZK channel,
Instagram profile and post, Threads profile and post, YouTube channel and video,
and X profile and tweet targets.

For a known intentional failure, use
`@pytest.mark.xfail(strict=True, reason="...")` on that target test and explain
the concrete failure. An unexpected pass then fails the suite so the marker can
be removed.
