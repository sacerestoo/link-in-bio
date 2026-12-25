import json
import logging
import os
import re
import secrets
from collections.abc import Callable, Mapping
from http import HTTPStatus
from typing import BinaryIO, TypeGuard, cast
from urllib.parse import parse_qs

from api.monitoring import configure_sentry, report_failure
from application import process_metadata_request
from contracts.errors import MetadataRequestError, UpstreamResponseError
from contracts.response import ProviderDataContractError
from contracts.settings import MAX_HTML_BYTES, MAX_REDIRECTS, REQUEST_TIMEOUT
from routing import URLNormalizationError

configure_sentry()
logger = logging.getLogger(__name__)
MAX_REQUEST_BYTES = 8192
WsgiEnviron = Mapping[str, object]
StartResponse = Callable[[str, list[tuple[str, str]]], object]


def _env_string(environ: WsgiEnviron, key: str, default: str = "") -> str:
    value = environ.get(key, default)
    return value if isinstance(value, str) else default


def _is_json_object(value: object) -> TypeGuard[dict[str, object]]:
    return isinstance(value, dict) and all(isinstance(key, str) for key in value)


def _is_authorized(environ: WsgiEnviron) -> bool | None:
    expected_token = os.environ.get("SCRAPPER_API_TOKEN", "").strip()
    if expected_token == "":
        return None
    authorization = _env_string(environ, "HTTP_AUTHORIZATION")
    scheme, separator, token = authorization.partition(" ")
    return (
        scheme.casefold() == "bearer"
        and separator == " "
        and secrets.compare_digest(token, expected_token)
    )


SECURITY_HEADERS = (
    ("Strict-Transport-Security", "max-age=31536000; includeSubDomains"),
    ("X-Content-Type-Options", "nosniff"),
    (
        "Content-Security-Policy",
        "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; script-src 'none'",
    ),
)


def _send_json(
    start_response: StartResponse,
    status: int,
    payload: Mapping[str, object],
    response_headers: Mapping[str, str] | None = None,
) -> list[bytes]:
    body = json.dumps(dict(payload), ensure_ascii=False).encode("utf-8")
    headers = [
        ("Content-Type", "application/json; charset=utf-8"),
        ("Content-Length", str(len(body))),
        ("Cache-Control", "no-store"),
        *SECURITY_HEADERS,
        ("Access-Control-Allow-Origin", "*"),
        ("Access-Control-Allow-Methods", "GET, POST, OPTIONS"),
        ("Access-Control-Allow-Headers", "Authorization, Content-Type"),
    ]
    revision = os.environ.get("VERCEL_GIT_COMMIT_SHA", "")
    if re.fullmatch(r"[0-9a-f]{40}", revision):
        headers.append(("X-Foundly-Scrapper-Revision", revision))
    if os.environ.get("VERCEL_ENV") == "preview":
        deployment = os.environ.get("VERCEL_URL", "")
        if re.fullmatch(r"scrapper-[a-z0-9]+-kinmongsang\.vercel\.app", deployment):
            headers.append(("X-Foundly-Scrapper-Deployment", deployment))
    if response_headers is not None:
        headers.extend(response_headers.items())
    _ = start_response(
        f"{status} {HTTPStatus(status).phrase}",
        headers,
    )
    return [body]


def _read_json_request(environ: WsgiEnviron) -> dict[str, object]:
    content_type = _env_string(environ, "CONTENT_TYPE").split(";", 1)[0].strip()
    if content_type.casefold() != "application/json":
        raise MetadataRequestError("Content-Type must be application/json.", 415)

    try:
        length = int(_env_string(environ, "CONTENT_LENGTH", "0"))
    except ValueError:
        raise MetadataRequestError("The request body length is invalid.") from None
    if length <= 0 or length > MAX_REQUEST_BYTES:
        raise MetadataRequestError("The request body is empty or too large.", 413)

    try:
        stream = cast(BinaryIO, environ.get("wsgi.input"))
        payload = cast(object, json.loads(stream.read(length)))
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise MetadataRequestError("The request body must be valid JSON.") from None
    if not _is_json_object(payload):
        raise MetadataRequestError("The request body must be a JSON object.")
    return payload


def handler(environ: WsgiEnviron, start_response: StartResponse) -> list[bytes]:
    method = _env_string(environ, "REQUEST_METHOD", "GET")
    if method == "OPTIONS":
        _ = start_response(
            "204 No Content",
            [
                *SECURITY_HEADERS,
                ("Allow", "GET, POST, OPTIONS"),
                ("Access-Control-Allow-Origin", "*"),
                ("Access-Control-Allow-Methods", "GET, POST, OPTIONS"),
                ("Access-Control-Allow-Headers", "Authorization, Content-Type"),
                ("Content-Length", "0"),
            ],
        )
        return []

    if method == "GET":
        query = parse_qs(_env_string(environ, "QUERY_STRING"), keep_blank_values=True)
        if "url" in query:
            return _send_json(
                start_response,
                405,
                {"error": "Metadata requests must use POST."},
            )
        return _send_json(
            start_response,
            200,
            {
                "service": "Meta Scout API",
                "status": "ok",
                "endpoint": "/api/metadata",
                "method": "POST",
                "request": {
                    "url": "https://example.com",
                    "provider": "generic",
                    "target": "webpage",
                },
                "default_mode": "fetcher",
                "modes": ["fetcher", "session"],
                "browser_rendering": False,
                "limits": {
                    "timeout_seconds": REQUEST_TIMEOUT,
                    "max_redirects": MAX_REDIRECTS,
                    "max_html_bytes": MAX_HTML_BYTES,
                },
            },
        )

    if method != "POST":
        return _send_json(
            start_response,
            405,
            {"error": "Only GET and POST requests are supported."},
        )

    authorized = _is_authorized(environ)
    if authorized is None:
        return _send_json(
            start_response,
            503,
            {"error": "Metadata service authentication is not configured."},
        )
    if not authorized:
        return _send_json(start_response, 401, {"error": "Unauthorized."})

    preview_headers: dict[str, str] = {}

    def record_unavailable(status: int, reason: str) -> None:
        preview_headers["X-Foundly-Upstream-Status"] = str(status)
        preview_headers["X-Foundly-Upstream-Reason"] = reason

    try:
        payload = _read_json_request(environ)
        result = process_metadata_request(
            payload.get("url"),
            payload.get("provider"),
            payload.get("target"),
            payload.get("mode", "fetcher"),
            payload.get("accessToken"),
            payload.get("clientId"),
            on_unavailable=record_unavailable
            if os.environ.get("VERCEL_ENV") == "preview"
            else None,
        )
    except URLNormalizationError as error:
        return _send_json(start_response, 400, {"error": str(error)})
    except MetadataRequestError as error:
        return _send_json(start_response, error.status, {"error": str(error)})
    except UpstreamResponseError as error:
        # 424, not 502: Cloudflare replaces a 502 from this origin with its own
        # error page, which drops X-Upstream-Status before the Server sees it.
        return _send_json(
            start_response,
            424,
            {
                "error": "The target page returned a non-success HTTP status.",
                "target_status": error.status,
            },
            response_headers={"X-Upstream-Status": str(error.status)},
        )
    except ProviderDataContractError as error:
        logger.error("Metadata response contract failed.")
        report_failure(error)
        payload: dict[str, object] = {
            "error": "Metadata response did not match its contract."
        }
        if os.environ.get("VERCEL_ENV") == "preview":
            payload.update(
                code="PROVIDER_DATA_CONTRACT_MISMATCH", diagnostic=str(error)
            )
        return _send_json(start_response, 502, payload)
    except Exception as error:
        logger.error("Metadata request failed.")
        report_failure(error)
        return _send_json(
            start_response,
            502,
            {
                "error": "Could not fetch the target page. Please check that the URL is accessible."
            },
        )

    return _send_json(start_response, 200, result, response_headers=preview_headers)
