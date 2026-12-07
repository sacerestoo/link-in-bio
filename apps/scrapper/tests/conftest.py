import json
import os
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import pytest
from dotenv import dotenv_values, load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env.local", override=False)

apps_dir = Path(__file__).resolve().parents[2]
twitch_local_env = dotenv_values(apps_dir / "token-manager" / ".env.local")
server_env = dotenv_values(apps_dir / "server" / ".env.local")
for key in (
    "TWITCH_CLIENT_ID",
    "TWITCH_CLIENT_SECRET",
):
    value = twitch_local_env.get(key) or server_env.get(key)
    if value:
        os.environ.setdefault(key, value)


@pytest.fixture(scope="session")
def twitch_credentials() -> tuple[str, str]:
    client_id = os.environ.get("TWITCH_CLIENT_ID", "").strip()
    client_secret = os.environ.get("TWITCH_CLIENT_SECRET", "").strip()
    if not client_id or not client_secret:
        pytest.skip("Twitch app credentials are not configured for live tests.")

    body = urlencode(
        {
            "client_id": client_id,
            "client_secret": client_secret,
            "grant_type": "client_credentials",
        }
    ).encode()
    request = Request(
        "https://id.twitch.tv/oauth2/token",
        data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    with urlopen(request, timeout=10) as response:
        payload = json.loads(response.read())
    token = payload.get("access_token") if isinstance(payload, dict) else None
    if not isinstance(token, str) or not token:
        pytest.fail("Twitch did not issue an app access token for live tests.")
    return token, client_id


def pytest_configure(config: pytest.Config) -> None:
    if os.environ.get("SCRAPPER_TEST_TRANSPORT") != "preview":
        return
    import application
    from application import metadata_service
    from tests.preview_transport import preview_metadata_request

    # Configure before test modules import the function, so their assertions
    # are unchanged and all live requests go through the deployed HTTP API.
    setattr(metadata_service, "process_metadata_request", preview_metadata_request)
    setattr(application, "process_metadata_request", preview_metadata_request)


@pytest.hookimpl(tryfirst=True)
def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    for item in items:
        if item.get_closest_marker("live") is None:
            continue
        parts = item.path.parts
        if "providers" in parts:
            provider = parts[parts.index("providers") + 1]
            group = "youtube" if provider == "youtube_music" else provider
            item.add_marker(pytest.mark.xdist_group(group))
