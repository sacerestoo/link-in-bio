import ipaddress
import re
import socket
from urllib.parse import urlsplit, urlunsplit

from contracts.errors import MetadataRequestError

MAX_URL_LENGTH = 2048
_DEFAULT_PORTS = {"http": 80, "https": 443}
_BLOCKED_SUFFIXES = (
    ".localhost",
    ".local",
    ".internal",
    ".test",
    ".invalid",
    ".example",
)


class URLNormalizationError(ValueError):
    pass


def _is_public_address(address: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped is not None:
        address = address.ipv4_mapped
    return address.is_global and not address.is_multicast and not address.is_reserved


def _normalize_host(host: str) -> str:
    host = host.rstrip(".")
    if not host or "%" in host:
        raise URLNormalizationError("The URL must contain a valid hostname.")

    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        try:
            ascii_host = host.encode("idna").decode("ascii").casefold()
        except UnicodeError:
            raise URLNormalizationError("The URL hostname is invalid.") from None

        labels = ascii_host.split(".")
        if len(ascii_host) > 253 or any(
            re.fullmatch(r"[a-z0-9](?:[a-z0-9-]*[a-z0-9])?", label) is None
            for label in labels
        ):
            raise URLNormalizationError("The URL hostname is invalid.")

        if ascii_host == "localhost" or ascii_host.endswith(_BLOCKED_SUFFIXES):
            raise URLNormalizationError("Only public website URLs are allowed.")
        return ascii_host

    if not _is_public_address(address):
        raise URLNormalizationError("Only public IP addresses are allowed.")
    return address.compressed.casefold()


def normalize_url(value: object) -> str:
    if not isinstance(value, str) or not value.strip():
        raise URLNormalizationError("Please provide a URL.")

    value = value.strip()
    if len(value) > MAX_URL_LENGTH:
        raise URLNormalizationError("URL must be 2,048 characters or fewer.")
    if any(ord(character) < 32 or ord(character) == 127 for character in value):
        raise URLNormalizationError("The URL contains invalid characters.")
    if "://" not in value:
        value = f"https://{value}"

    try:
        parts = urlsplit(value)
        port = parts.port
    except ValueError:
        raise URLNormalizationError("Please check the URL format.") from None

    scheme = parts.scheme.casefold()
    if scheme not in _DEFAULT_PORTS:
        raise URLNormalizationError("Only HTTP or HTTPS URLs are allowed.")
    if not parts.hostname or parts.username is not None or parts.password is not None:
        raise URLNormalizationError(
            "The URL must include a hostname and must not contain user information."
        )
    if port is not None and port != _DEFAULT_PORTS[scheme]:
        raise URLNormalizationError("Only standard web ports (80 and 443) are allowed.")

    host = _normalize_host(parts.hostname)
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        host_for_url = host
    else:
        host_for_url = f"[{host}]" if address.version == 6 else host

    return urlunsplit((scheme, host_for_url, parts.path or "/", parts.query, ""))


def resolve_public_url(value: object) -> tuple[str, tuple[str, ...]]:
    normalized_url = normalize_url(value)
    parts = urlsplit(normalized_url)
    host = parts.hostname
    if host is None:
        raise MetadataRequestError("The URL must include a hostname.")

    try:
        ipaddress.ip_address(host)
    except ValueError:
        try:
            records = socket.getaddrinfo(
                host, _DEFAULT_PORTS[parts.scheme], type=socket.SOCK_STREAM
            )
        except OSError:
            raise MetadataRequestError("Could not resolve the URL hostname.") from None

        addresses: dict[str, None] = {}
        for record in records:
            try:
                address = ipaddress.ip_address(record[4][0])
            except ValueError:
                continue
            if not _is_public_address(address) or "%" in str(address):
                raise MetadataRequestError(
                    "Only URLs that resolve to public IP addresses are allowed.",
                    403,
                )
            addresses[address.compressed] = None

        if not addresses:
            raise MetadataRequestError("Could not resolve the URL hostname.")
        return normalized_url, tuple(addresses)

    # The validated literal goes in the URL itself and needs no DNS override.
    return normalized_url, ()


def validate_public_url(value: object) -> str:
    normalized_url, _ = resolve_public_url(value)
    return normalized_url
