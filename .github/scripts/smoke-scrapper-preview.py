"""Exercise the deployed Preview, never the production Scrapper."""

import json
import os
import re
import sys
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

from contracts.response import validate_provider_data

PREVIEW_URL = "https://scrapper-git-dev-kinmongsang.vercel.app/api/metadata"
REVISION_HEADER = "X-Foundly-Scrapper-Revision"
CASES = (
    ("youtube", "channel", "https://www.youtube.com/@ukitivi", "channel_id", str),
    (
        "youtube",
        "video",
        "https://www.youtube.com/watch?v=jfKfPfyJRdk",
        "video_id",
        str,
    ),
    ("twitch", "profile", "https://www.twitch.tv/auddk_77", "login", str),
    (
        "soundcloud",
        "track",
        "https://soundcloud.com/forss/flickermood",
        "duration_ms",
        int,
    ),
    ("note", "creator", "https://note.com/info", "creator_id", str),
    ("github", "repository", "https://github.com/vercel/next.js", "star_count", int),
    (
        "chzzk",
        "channel",
        "https://chzzk.naver.com/a6c4ddb09cdb160478996007bff35296",
        "channel_id",
        str,
    ),
    (
        "product_hunt",
        "product",
        "https://www.producthunt.com/products/cursor",
        "slug",
        str,
    ),
)


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


OPENER = build_opener(NoRedirects())


def request_json(request):
    with OPENER.open(request, timeout=20) as response:
        data = json.loads(response.read(262144))
        if not isinstance(data, dict):
            raise ValueError("Expected an object.")
        return response.status, response.headers.get(REVISION_HEADER), data


def wait_for_preview(sha):
    for attempt in range(25):
        try:
            status, revision, _ = request_json(Request(PREVIEW_URL))
            if status == 200 and revision == sha:
                print(
                    f"Confirmed deployed Scrapper Preview revision {sha}.", flush=True
                )
                return
        except (URLError, TimeoutError, ValueError):
            pass
        if attempt < 24:
            sleep(6)
    raise SystemExit("Scrapper Preview did not serve the candidate revision.")


def twitch_auth():
    client_id = os.environ["TWITCH_CLIENT_ID"]
    body = urlencode(
        {
            "client_id": client_id,
            "client_secret": os.environ["TWITCH_CLIENT_SECRET"],
            "grant_type": "client_credentials",
        }
    ).encode()
    try:
        _, _, data = request_json(
            Request(
                "https://id.twitch.tv/oauth2/token",
                data=body,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                method="POST",
            )
        )
        token = data.get("access_token")
        if isinstance(token, str) and token:
            return {"accessToken": token, "clientId": client_id}
    except (URLError, TimeoutError, ValueError):
        pass
    raise SystemExit(
        "Could not obtain a Twitch app access token for Preview verification."
    )


def request_case(payload, token):
    request = Request(
        PREVIEW_URL,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    for attempt in range(2):
        try:
            return request_json(request)
        except HTTPError as error:
            if attempt or error.code not in (429, 503, 504):
                raise RuntimeError(f"HTTP {error.code}") from None
        except (URLError, TimeoutError):
            if attempt:
                raise RuntimeError("Network request did not complete.") from None
        sleep(2)
    raise AssertionError("Smoke request did not return a result.")


def check_case(case, sha, token, twitch):
    provider, target, url, key, field_type = case
    label = f"{provider}/{target}"
    payload = {"url": url, "provider": provider, "target": target, "mode": "fetcher"}
    if provider == "twitch":
        payload.update(twitch)
    try:
        status, revision, body = request_case(payload, token)
    except (RuntimeError, ValueError) as error:
        raise SystemExit(f"{label}: {error}") from None
    if status != 200 or revision != sha:
        raise SystemExit(f"{label}: unexpected HTTP status or deployment revision.")
    if (
        body.get("provider") != provider
        or body.get("target_type") != target
        or body.get("is_fallback") is not False
        or not isinstance(body.get("title"), str)
        or not body["title"].strip()
    ):
        raise SystemExit(f"{label}: Preview did not return complete metadata.")
    data = body.get("provider_data")
    value = data.get(key) if isinstance(data, dict) else None
    if not isinstance(data, dict) or type(value) is not field_type or value == "":
        raise SystemExit(f"{label}: missing or invalid {key}.")
    try:
        validate_provider_data(provider, data)
    except ValueError:
        raise SystemExit(
            f"{label}: provider data violates the shared contract."
        ) from None
    print(f"{label}: HTTP 200, expected revision and metadata.", flush=True)


def main():
    sha = os.environ.get("GITHUB_SHA", "")
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise SystemExit("Missing candidate commit SHA.")
    token = os.environ["SCRAPPER_PREVIEW_API_TOKEN"]
    wait_for_preview(sha)
    twitch = twitch_auth()
    for case in CASES:
        check_case(case, sha, token, twitch)
    return 0


if __name__ == "__main__":
    sys.exit(main())
