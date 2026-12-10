import socket

import pytest

from routing import URLNormalizationError, normalize_url
from routing.url_safety import resolve_public_url


@pytest.mark.parametrize(
    ("value", "expected"),
    (
        ("example.com", "https://example.com/"),
        (" HTTPS://Example.COM./path?q=1#frag ", "https://example.com/path?q=1"),
        ("http://example.com:80/a", "http://example.com/a"),
        ("https://[2606:4700:4700::1111]/", "https://[2606:4700:4700::1111]/"),
    ),
)
def test_normalize_url_returns_canonical_public_url(value: str, expected: str) -> None:
    assert normalize_url(value) == expected


@pytest.mark.parametrize(
    "value",
    (
        "",
        None,
        "ftp://example.com/",
        "https://user:pass@example.com/",
        "https://example.com:8443/",
        "http://localhost/",
        "https://service.internal/",
        "http://127.0.0.1/",
        "http://10.0.0.1/",
        "http://[::1]/",
        "https://exa mple.com/",
        "https://example.com/a\x00b",
        "https://example.com/" + "a" * 2048,
    ),
)
def test_normalize_url_rejects_non_public_or_malformed_urls(value: object) -> None:
    with pytest.raises(URLNormalizationError):
        normalize_url(value)


def test_resolve_public_url_keeps_all_verified_connections(monkeypatch) -> None:
    def on_resolve(host, port, *, type):
        assert (host, port, type) == ("example.com", 443, socket.SOCK_STREAM)
        ipv4 = (socket.AF_INET, type, 6, "", ("93.184.216.34", port))
        ipv6 = (
            socket.AF_INET6,
            type,
            6,
            "",
            ("2606:2800:220:1:248:1893:25c8:1946", port, 0, 0),
        )
        return [ipv4, ipv4, ipv6]

    monkeypatch.setattr(socket, "getaddrinfo", on_resolve)
    assert resolve_public_url("https://example.com/") == (
        "https://example.com/",
        ("93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946"),
    )
