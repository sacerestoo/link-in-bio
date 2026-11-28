import html
import re

from contracts.response import ExtractedMetadata
from contracts.source import MetadataSource


def _meta(page) -> dict[str, str]:
    values: dict[str, str] = {}
    for element in page.css("meta"):
        attrs = element.attrib
        key = (
            attrs.get("property") or attrs.get("name") or attrs.get("itemprop") or ""
        ).casefold()
        content = html.unescape(attrs.get("content", "")).strip()
        if key and content:
            values.setdefault(key, content)
    return values


def _profile_parts(page, metadata: ExtractedMetadata) -> tuple[str, str, str, str]:
    values = _meta(page)
    canonical = str(metadata.get("canonical_url") or metadata["final_url"])
    person_slug = canonical.rstrip("/").rsplit("/", 1)[-1]
    display_name = values.get("profile:first_name", "")
    last_name = values.get("profile:last_name", "")
    name = " ".join(part for part in (display_name, last_name) if part)
    if not name:
        name = " ".join(page.css("h1::text").getall()).strip()
    description = values.get("og:description", "") or values.get("description", "")
    headline = description.split(" · ", 1)[0].strip()
    if not headline:
        title = values.get("og:title", "")
        headline = title.split(" - ", 1)[1].split(" | ", 1)[0] if " - " in title else ""
    return person_slug, name, headline, values.get("og:image", "")


def extract_profile_data(
    page: object, metadata: ExtractedMetadata
) -> dict[str, object]:
    person_slug, full_name, headline, image_url = _profile_parts(page, metadata)
    values = _meta(page)
    description = values.get("og:description", "") or values.get("description", "")
    parts = [part.strip() for part in description.split(" · ") if part.strip()]
    return {
        "person_slug": person_slug,
        "full_name": full_name,
        "headline": headline,
        "profile_image_url": image_url,
        "bio": parts[1] if len(parts) > 1 else description,
        "location": next(
            (
                part.removeprefix("Location: ")
                for part in parts
                if part.startswith("Location:")
            ),
            "",
        ),
    }


def extract_company_data(
    page: object, metadata: ExtractedMetadata
) -> dict[str, object]:
    values = _meta(page)
    canonical = str(metadata.get("canonical_url") or metadata["final_url"])
    organization_slug = canonical.rstrip("/").rsplit("/", 1)[-1]
    name = values.get("og:title", "").removesuffix(" | LinkedIn")
    description = values.get("og:description", "") or values.get("description", "")
    follower_match = re.search(r"([\d,]+) followers on LinkedIn", description)
    company_description = description.split(" followers on LinkedIn. ", 1)
    image_url = values.get("og:image", "")
    return {
        "organization_slug": organization_slug,
        "company_name": name,
        "description": company_description[-1]
        if len(company_description) > 1
        else description,
        "followers_count": int(follower_match.group(1).replace(",", ""))
        if follower_match
        else 0,
        "logo_url": image_url,
        "website_url": canonical,
    }


PROFILE_SOURCE = MetadataSource(extract_provider_data=extract_profile_data)
COMPANY_SOURCE = MetadataSource(extract_provider_data=extract_company_data)
