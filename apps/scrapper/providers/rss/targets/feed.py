import re
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

from contracts.response import ExtractedMetadata
from contracts.source import MetadataSource
from providers.base import ProviderTarget

_XML_TYPES = (
    "application/rss+xml",
    "application/atom+xml",
    "application/xml",
    "text/xml",
)
_ATOM_NAMESPACE = "{http://www.w3.org/2005/Atom}"
_RSS_NAMESPACE = "{http://purl.org/rss/1.0/}"


def _web_url(base: str, value: str) -> str:
    if not value:
        return ""
    resolved = urljoin(base, value.strip())
    parsed = urlsplit(resolved)
    return resolved if parsed.scheme in ("http", "https") and parsed.hostname else ""


def _text(node: ElementTree.Element, tag: str) -> str:
    return " ".join((node.findtext(tag) or "").split())


def _extract_feed(
    page, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    body = page.body or b""
    # Feed metadata never needs DTDs or entity declarations.
    if re.search(rb"<!\s*(?:DOCTYPE|ENTITY)", body.replace(b"\0", b""), re.IGNORECASE):
        raise ValueError("Feed XML must not contain a document type.")
    root = ElementTree.fromstring(body)
    if root.tag == f"{_ATOM_NAMESPACE}feed":
        node, ns = root, _ATOM_NAMESPACE
        description = _text(node, f"{ns}subtitle")
        image = _text(node, f"{ns}logo") or _text(node, f"{ns}icon")
        home = next(
            (
                link.get("href", "")
                for link in node.findall(f"{ns}link")
                if link.get("rel", "alternate") == "alternate"
            ),
            "",
        )
    else:
        ns = _RSS_NAMESPACE if root.tag.endswith("}RDF") else ""
        channel = root.find(f"{ns}channel")
        if channel is None:
            raise ValueError("Feed XML does not contain a channel.")
        node = channel
        description = _text(node, f"{ns}description")
        image = _text(node, f"{ns}image/{ns}url")
        home = _text(node, f"{ns}link")
    title = _text(node, f"{ns}title")
    if not title:
        raise ValueError("Feed XML does not expose a title.")
    return {
        "requested_url": requested_url,
        "final_url": final_url,
        "provider": provider,
        "http_status": page.status,
        "title": title[:500],
        "description": description[:2000],
        "image_url": _web_url(final_url, image),
        "site_name": (urlsplit(_web_url(final_url, home) or final_url).hostname or ""),
        "type": "feed",
        "canonical_url": final_url,
        "favicon_url": "",
    }


TARGET = ProviderTarget(
    target_type="feed",
    source=MetadataSource(
        headers={"Accept": ", ".join(_XML_TYPES)},
        accepted_content_types=_XML_TYPES,
        extract_metadata=_extract_feed,
    ),
)
