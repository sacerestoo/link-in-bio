import pytest

from routing import URLNormalizationError, normalize_url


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
