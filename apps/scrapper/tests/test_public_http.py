from unittest.mock import patch

import pytest
from curl_cffi import Curl, CurlOpt
from curl_cffi.requests import Headers, Session
from curl_cffi.requests import Response as CurlResponse

from contracts.errors import MetadataRequestError
from sources.public_http import fetch_public_page


def test_public_fetch_checks_and_uses_each_destination_without_rewriting_hostname():
    first_url = "https://example.com/start"
    last_url = "https://example.org/final"
    first = CurlResponse()
    first.url = first_url
    first.status_code = 302
    first.headers = Headers({"Location": last_url})
    last = CurlResponse()
    last.url = last_url
    last.status_code = 200
    last.headers = Headers({"Content-Type": "text/html"})
    last.content = b"<html><title>Example</title></html>"
    expected = iter(
        (
            (first_url, b"example.com:443:93.184.216.34", first),
            (last_url, b"example.org:443:93.184.216.35", last),
        )
    )
    sessions = []

    def on_get(session, url, **kwargs):
        expected_url, pin, response = next(expected)
        assert url == expected_url
        assert session.curl_options[CurlOpt.RESOLVE] == [pin]
        assert session.curl_options[CurlOpt.PROXY] == ""
        assert session.curl_options[CurlOpt.FRESH_CONNECT] == 1
        assert kwargs["verify"] is True
        assert kwargs["allow_redirects"] is False
        assert ("X-Example" in kwargs["headers"]) == (url == first_url)
        sessions.append(session)
        return response

    with (
        patch("sources.public_http.resolve_public_url") as resolve,
        patch.object(Session, "get", autospec=True, side_effect=on_get),
    ):
        resolve.side_effect = [
            (first_url, ("93.184.216.34",)),
            (last_url, ("93.184.216.35",)),
        ]
        page = fetch_public_page(first_url, "session", {"X-Example": "public"})

    assert [call.args[0] for call in resolve.call_args_list] == [first_url, last_url]
    assert sessions[0] is sessions[1]
    assert page.url == last_url
    assert page.status == 200
    assert page.css("title::text").get() == "Example"


def test_public_fetch_checks_redirect_before_opening_another_connection():
    first_url = "https://example.com/start"
    second_url = "https://example.org/final"
    first = CurlResponse()
    first.url = first_url
    first.status_code = 302
    first.headers = Headers({"Location": second_url})

    with (
        patch("sources.public_http.resolve_public_url") as resolve,
        patch.object(Session, "get", return_value=first) as get,
    ):
        resolve.side_effect = [
            (first_url, ("93.184.216.34",)),
            MetadataRequestError("Destination rejected by the URL policy.", 403),
        ]
        with pytest.raises(MetadataRequestError, match="Destination rejected"):
            fetch_public_page(first_url, "fetcher")

    get.assert_called_once()
    assert resolve.call_args.args == (second_url,)


def test_native_curl_applies_resolve_before_outbound_connection():
    class StopBeforeNetwork(Exception):
        pass

    url = "https://example.com/"
    with (
        patch(
            "sources.public_http.resolve_public_url",
            return_value=(url, ("93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946")),
        ),
        patch.object(Curl, "perform", side_effect=StopBeforeNetwork) as perform,
    ):
        with pytest.raises(StopBeforeNetwork):
            fetch_public_page(url, "fetcher")

    perform.assert_called_once()
