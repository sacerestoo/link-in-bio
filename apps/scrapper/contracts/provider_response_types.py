# Generated from packages/contracts/src/metadata.ts and provider-data.ts. Do not edit.
from typing import Literal, TypeAlias

from contracts.metadata_response_fields import MetadataResponseFields
from contracts.provider_data_types import (
    AppleMusicProviderData,
    AppStoreProviderData,
    BehanceProviderData,
    BuyMeACoffeeProviderData,
    ChzzkProviderData,
    DiscordProviderData,
    DribbbleProviderData,
    FacebookProviderData,
    FigmaProviderData,
    GenericProviderData,
    GhostProviderData,
    GithubProviderData,
    GooglePlayProviderData,
    GumroadProviderData,
    HashnodeProviderData,
    InstagramProviderData,
    KoFiProviderData,
    LinkedinProviderData,
    MediumProviderData,
    NoteProviderData,
    PatreonProviderData,
    PinterestProviderData,
    ProductHuntProviderData,
    RedditProviderData,
    RssProviderData,
    SoopProviderData,
    SoundcloudProviderData,
    SpotifyProviderData,
    SubstackProviderData,
    ThreadsProviderData,
    TiktokProviderData,
    TwitchProviderData,
    XProviderData,
    YoutubeMusicProviderData,
    YoutubeProviderData,
)


class GenericMetadataResponse(MetadataResponseFields):
    provider: Literal["generic"]
    provider_data: GenericProviderData


class AppleMusicMetadataResponse(MetadataResponseFields):
    provider: Literal["apple_music"]
    provider_data: AppleMusicProviderData


class AppStoreMetadataResponse(MetadataResponseFields):
    provider: Literal["app_store"]
    provider_data: AppStoreProviderData


class BehanceMetadataResponse(MetadataResponseFields):
    provider: Literal["behance"]
    provider_data: BehanceProviderData


class BuyMeACoffeeMetadataResponse(MetadataResponseFields):
    provider: Literal["buy_me_a_coffee"]
    provider_data: BuyMeACoffeeProviderData


class ChzzkMetadataResponse(MetadataResponseFields):
    provider: Literal["chzzk"]
    provider_data: ChzzkProviderData


class DiscordMetadataResponse(MetadataResponseFields):
    provider: Literal["discord"]
    provider_data: DiscordProviderData


class DribbbleMetadataResponse(MetadataResponseFields):
    provider: Literal["dribbble"]
    provider_data: DribbbleProviderData


class FacebookMetadataResponse(MetadataResponseFields):
    provider: Literal["facebook"]
    provider_data: FacebookProviderData


class FigmaMetadataResponse(MetadataResponseFields):
    provider: Literal["figma"]
    provider_data: FigmaProviderData


class GhostMetadataResponse(MetadataResponseFields):
    provider: Literal["ghost"]
    provider_data: GhostProviderData


class GithubMetadataResponse(MetadataResponseFields):
    provider: Literal["github"]
    provider_data: GithubProviderData


class GooglePlayMetadataResponse(MetadataResponseFields):
    provider: Literal["google_play"]
    provider_data: GooglePlayProviderData


class GumroadMetadataResponse(MetadataResponseFields):
    provider: Literal["gumroad"]
    provider_data: GumroadProviderData


class HashnodeMetadataResponse(MetadataResponseFields):
    provider: Literal["hashnode"]
    provider_data: HashnodeProviderData


class InstagramMetadataResponse(MetadataResponseFields):
    provider: Literal["instagram"]
    provider_data: InstagramProviderData


class KoFiMetadataResponse(MetadataResponseFields):
    provider: Literal["ko_fi"]
    provider_data: KoFiProviderData


class LinkedinMetadataResponse(MetadataResponseFields):
    provider: Literal["linkedin"]
    provider_data: LinkedinProviderData


class MediumMetadataResponse(MetadataResponseFields):
    provider: Literal["medium"]
    provider_data: MediumProviderData


class NoteMetadataResponse(MetadataResponseFields):
    provider: Literal["note"]
    provider_data: NoteProviderData


class PatreonMetadataResponse(MetadataResponseFields):
    provider: Literal["patreon"]
    provider_data: PatreonProviderData


class PinterestMetadataResponse(MetadataResponseFields):
    provider: Literal["pinterest"]
    provider_data: PinterestProviderData


class ProductHuntMetadataResponse(MetadataResponseFields):
    provider: Literal["product_hunt"]
    provider_data: ProductHuntProviderData


class RedditMetadataResponse(MetadataResponseFields):
    provider: Literal["reddit"]
    provider_data: RedditProviderData


class RssMetadataResponse(MetadataResponseFields):
    provider: Literal["rss"]
    provider_data: RssProviderData


class SoopMetadataResponse(MetadataResponseFields):
    provider: Literal["soop"]
    provider_data: SoopProviderData


class SoundcloudMetadataResponse(MetadataResponseFields):
    provider: Literal["soundcloud"]
    provider_data: SoundcloudProviderData


class SpotifyMetadataResponse(MetadataResponseFields):
    provider: Literal["spotify"]
    provider_data: SpotifyProviderData


class SubstackMetadataResponse(MetadataResponseFields):
    provider: Literal["substack"]
    provider_data: SubstackProviderData


class ThreadsMetadataResponse(MetadataResponseFields):
    provider: Literal["threads"]
    provider_data: ThreadsProviderData


class TiktokMetadataResponse(MetadataResponseFields):
    provider: Literal["tiktok"]
    provider_data: TiktokProviderData


class TwitchMetadataResponse(MetadataResponseFields):
    provider: Literal["twitch"]
    provider_data: TwitchProviderData


class XMetadataResponse(MetadataResponseFields):
    provider: Literal["x"]
    provider_data: XProviderData


class YoutubeMetadataResponse(MetadataResponseFields):
    provider: Literal["youtube"]
    provider_data: YoutubeProviderData


class YoutubeMusicMetadataResponse(MetadataResponseFields):
    provider: Literal["youtube_music"]
    provider_data: YoutubeMusicProviderData


MetadataResponse: TypeAlias = (
    GenericMetadataResponse
    | AppleMusicMetadataResponse
    | AppStoreMetadataResponse
    | BehanceMetadataResponse
    | BuyMeACoffeeMetadataResponse
    | ChzzkMetadataResponse
    | DiscordMetadataResponse
    | DribbbleMetadataResponse
    | FacebookMetadataResponse
    | FigmaMetadataResponse
    | GhostMetadataResponse
    | GithubMetadataResponse
    | GooglePlayMetadataResponse
    | GumroadMetadataResponse
    | HashnodeMetadataResponse
    | InstagramMetadataResponse
    | KoFiMetadataResponse
    | LinkedinMetadataResponse
    | MediumMetadataResponse
    | NoteMetadataResponse
    | PatreonMetadataResponse
    | PinterestMetadataResponse
    | ProductHuntMetadataResponse
    | RedditMetadataResponse
    | RssMetadataResponse
    | SoopMetadataResponse
    | SoundcloudMetadataResponse
    | SpotifyMetadataResponse
    | SubstackMetadataResponse
    | ThreadsMetadataResponse
    | TiktokMetadataResponse
    | TwitchMetadataResponse
    | XMetadataResponse
    | YoutubeMetadataResponse
    | YoutubeMusicMetadataResponse
)
