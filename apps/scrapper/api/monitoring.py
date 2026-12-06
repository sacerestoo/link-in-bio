"""Minimal Sentry reporting for the Scrapper function."""

import logging
import os
import re
from uuid import UUID

import sentry_sdk
from sentry_sdk import logger as sentry_logger
from sentry_sdk.types import Event, Hint

logger = logging.getLogger(__name__)
_FAILURE_MESSAGE = "Scrapper metadata request failed."


def _scrub_event(event: Event, _hint: Hint) -> Event:
    # Provider exceptions can contain submitted URLs or authorization details.
    for key in ("request", "user", "extra", "breadcrumbs", "logentry", "message"):
        event.pop(key, None)
    for exception in event.get("exception", {}).get("values", []):
        exception["value"] = _FAILURE_MESSAGE
    return event


def configure_sentry() -> None:
    dsn = os.environ.get("SENTRY_DSN", "").strip()
    if not dsn:
        return

    environment = (
        os.environ.get("SENTRY_ENVIRONMENT")
        or os.environ.get("VERCEL_TARGET_ENV")
        or os.environ.get("VERCEL_ENV")
        or "development"
    )
    if environment == "preview":
        environment = "staging"
    release = os.environ.get("SENTRY_RELEASE")
    if not release and (commit_sha := os.environ.get("VERCEL_GIT_COMMIT_SHA")):
        release = f"foundly-scrapper@{commit_sha}"

    try:
        sentry_sdk.init(
            dsn=dsn,
            environment=environment,
            release=release,
            default_integrations=False,
            send_default_pii=False,
            include_local_variables=False,
            include_source_context=False,
            max_breadcrumbs=0,
            enable_logs=True,
            before_send=_scrub_event,
        )
    except Exception:
        # A misconfigured telemetry sink must not take the API out of service.
        logger.error("Scrapper Sentry initialization failed.")


def report_failure(error: Exception) -> None:
    if not sentry_sdk.get_client().is_active():
        return
    try:
        sentry_sdk.capture_exception(error)
        sentry_logger.error(_FAILURE_MESSAGE)
        # Vercel can freeze the function right after the WSGI response.
        sentry_sdk.flush(timeout=0.75)
    except Exception:
        logger.error("Scrapper Sentry reporting failed.")


def report_probe(probe_id: UUID) -> str | None:
    client = sentry_sdk.get_client()
    release: object = client.options.get("release")
    if (
        not client.is_active()
        or not isinstance(release, str)
        or re.fullmatch(r"foundly-scrapper@[0-9a-f]{40}", release) is None
    ):
        return None
    try:
        sentry_logger.info(
            "Foundly deployment verification",
            attributes={"probe_id": str(probe_id)},
        )
        sentry_sdk.flush(timeout=0.75)
    except Exception:
        logger.error("Scrapper Sentry probe reporting failed.")
        return None
    return release
