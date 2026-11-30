import html
import json
import re
from urllib.parse import quote, urlsplit

from contracts.response import ExtractedMetadata
from contracts.source import FetchedPage, MetadataSource
from sources.fetcher import FetchMode, fetch_page


def _json_url(url: str, target: str) -> str:
    parsed = urlsplit(url)
    hostname = (parsed.hostname or "").casefold()
    if hostname != "gumroad.com" and not hostname.endswith(".gumroad.com"):
        raise ValueError("Gumroad targets must use a Gumroad host.")
    if target == "product":
        path = parsed.path.rstrip("/")
        return f"{parsed.scheme}://{parsed.netloc}{path}.json"

    handle = (parsed.hostname or "").split(".", 1)[0]
    if handle in {"gumroad", "www"}:
        handle = parsed.path.strip("/").split("/", 1)[0]
    return f"https://gumroad.com/{quote(handle, safe='')}.json"


def _fetch(url: str, mode: FetchMode, target: str, **kwargs):
    return fetch_page(_json_url(url, target), mode, **kwargs)


def fetch_creator(url: str, mode: FetchMode, **kwargs):
    return _fetch(url, mode, "creator", **kwargs)


def fetch_product(url: str, mode: FetchMode, **kwargs):
    return _fetch(url, mode, "product", **kwargs)


def _payload(page) -> dict[str, object]:
    value = json.loads((page.body or b"{}").decode("utf-8", "replace"))
    if not isinstance(value, dict):
        raise ValueError("Gumroad returned an unexpected JSON payload.")
    return value


def _plain_text(value: object, limit: int = 2000) -> str:
    if not isinstance(value, str):
        return ""
    value = re.sub(r"<[^>]+>", " ", value)
    return " ".join(html.unescape(value).split())[:limit]


def extract_creator_metadata(
    page: FetchedPage, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    data = _payload(page)
    profile_url = str(data.get("profile_url") or requested_url)
    return {
        "requested_url": requested_url,
        "final_url": profile_url,
        "provider": provider,
        "http_status": page.status,
        "title": str(data.get("name") or data.get("username") or ""),
        "description": str(data.get("bio") or ""),
        "image_url": str(data.get("avatar_url") or ""),
        "site_name": "Gumroad",
        "type": "profile",
        "canonical_url": profile_url,
        "favicon_url": "https://gumroad.com/favicon.ico",
    }


def extract_creator_data(page, metadata: ExtractedMetadata) -> dict[str, object]:
    data = _payload(page)
    products = data.get("products")
    products = products if isinstance(products, list) else []
    return {
        "creator_id": data.get("id", ""),
        "creator_handle": data.get("username", ""),
        "display_name": data.get("name", ""),
        "bio": data.get("bio", ""),
        "profile_image_url": data.get("avatar_url", ""),
        "profile_url": data.get("profile_url", metadata.get("canonical_url", "")),
        "twitter_handle": data.get("twitter_handle", ""),
        "is_verified": bool(data.get("is_verified", False)),
        "product_count": len(products),
        "products": [
            {
                "product_id": item.get("id", ""),
                "product_slug": item.get("permalink", ""),
                "product_name": item.get("name", ""),
                "product_url": item.get("url", ""),
                "price_cents": item.get("price_cents", 0),
                "currency": item.get("currency_code", ""),
            }
            for item in products
            if isinstance(item, dict)
        ],
    }


def extract_product_metadata(
    page: FetchedPage, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    data = _payload(page)
    canonical = str(data.get("url") or requested_url)
    description = _plain_text(data.get("summary") or data.get("description_html"))
    return {
        "requested_url": requested_url,
        "final_url": canonical,
        "provider": provider,
        "http_status": page.status,
        "title": str(data.get("name") or ""),
        "description": description,
        "image_url": str(data.get("thumbnail_url") or ""),
        "site_name": "Gumroad",
        "type": "product",
        "canonical_url": canonical,
        "favicon_url": "https://gumroad.com/favicon.ico",
    }


def extract_product_data(page, metadata: ExtractedMetadata) -> dict[str, object]:
    data = _payload(page)
    seller = data.get("seller")
    seller = seller if isinstance(seller, dict) else {}
    price_cents = data.get("price_cents")
    currency = str(data.get("currency_code") or "")
    price = price_cents / 100 if isinstance(price_cents, (int, float)) else None
    return {
        "product_id": data.get("id", ""),
        "product_slug": data.get("permalink", ""),
        "product_name": data.get("name", ""),
        "product_type": data.get("native_type", ""),
        "seller_name": seller.get("name", ""),
        "seller_url": seller.get("profile_url", ""),
        "seller_avatar_url": seller.get("avatar_url", ""),
        "price": price,
        "price_cents": price_cents,
        "currency": currency,
        "price_formatted": data.get("price_formatted", ""),
        "is_pay_what_you_want": bool(data.get("is_pay_what_you_want", False)),
        "is_recurring": bool(data.get("is_recurring_billing", False)),
        "description": _plain_text(data.get("summary") or data.get("description_html")),
        "image_url": data.get("thumbnail_url", ""),
        "created_at": data.get("created_at", ""),
        "updated_at": data.get("updated_at", ""),
    }


CREATOR_SOURCE = MetadataSource(
    fetch=fetch_creator,
    accepted_content_types=("application/json",),
    extract_metadata=extract_creator_metadata,
    extract_provider_data=extract_creator_data,
)
PRODUCT_SOURCE = MetadataSource(
    fetch=fetch_product,
    accepted_content_types=("application/json",),
    extract_metadata=extract_product_metadata,
    extract_provider_data=extract_product_data,
)
