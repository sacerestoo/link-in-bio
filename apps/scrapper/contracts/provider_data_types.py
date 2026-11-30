# Generated from packages/contracts/src/provider-data.ts. Do not edit.
from __future__ import annotations

from typing import TypeAlias, TypedDict


class GenericProviderData(TypedDict, total=False):
    pass


class AppleMusicProviderDataTracksItem(TypedDict, total=False):
    song_id: str
    song_name: str
    song_url: str
    duration: str


class AppleMusicProviderData(TypedDict, total=False):
    album_id: str
    album_name: str
    album_url: str
    artist_id: str
    artist_name: str
    artist_url: str
    description: str
    duration: str
    image_url: str
    playlist_id: str
    playlist_name: str
    playlist_url: str
    preview_url: str
    release_date: str
    song_id: str
    song_name: str
    song_url: str
    track_count: int
    tracks: list[AppleMusicProviderDataTracksItem]


class AppStoreProviderData(TypedDict, total=False):
    app_id: int
    app_name: str
    bundle_id: str
    category: str
    content_rating: str
    currency: str
    current_version_release_date: str
    developer_name: str
    developer_url: str
    ipad_screenshots: list[str]
    minimum_os_version: str
    price: float | str | None
    price_formatted: str
    rating: float
    rating_count: int
    release_date: str
    screenshots: list[str]
    version: str


class BehanceProviderData(TypedDict, total=False):
    avatar_url: str
    bio: str
    description: str
    display_name: str
    follower_count: int
    image_urls: list[str]
    location: str
    modified_at: str
    occupation: str
    owner_name: str
    owner_url: str
    profile_url: str
    project_count: int
    project_id: str
    project_title: str
    project_url: str
    published_at: str
    tags: list[str]
    username: str


class BuyMeACoffeeProviderData(TypedDict, total=False):
    bio: str
    creator_handle: str
    display_name: str
    profile_image_url: str
    support_url: str
    supporter_count: int
    supporter_count_approximate: bool
    supporter_count_text: str
    tagline: str


class ChzzkProviderData(TypedDict, total=False):
    channel_id: str
    channel_image_url: str
    channel_name: str
    follower_count: int
    verified_mark: bool


class DiscordProviderData(TypedDict, total=False):
    approximate_member_count: int
    approximate_presence_count: int
    expires_at: str | None
    guild_banner_url: str
    guild_description: str
    guild_icon_url: str
    guild_name: str
    invite_code: str
    invite_url: str


class DribbbleProviderData(TypedDict, total=False):
    author_name: str
    bio: str
    display_name: str
    image_url: str
    profile_image_url: str
    published_at: str
    shot_id: str
    title: str
    username: str


class FacebookProviderData(TypedDict, total=False):
    author_image_url: str
    author_name: str
    author_url: str
    available: bool
    comment_count: int
    created_at: str
    description: str
    display_name: str
    follower_count: int
    image_url: str
    like_count: int
    permalink: str
    post_id: str
    profile_id: str
    profile_image_url: str
    profile_url: str
    reaction_count: int
    share_count: int
    talking_about_count: int
    text: str
    text_excerpt: str
    username: str


class FigmaProviderData(TypedDict, total=False):
    pass


class GhostProviderDataAuthorsItem(TypedDict, total=False):
    name: str
    url: str


class GhostProviderData(TypedDict, total=False):
    author_name: str
    author_url: str
    authors: list[GhostProviderDataAuthorsItem]
    canonical_url: str
    content_api_used: bool
    content_html: str
    cover_image_url: str
    excerpt: str
    feature_image_url: str
    generator: str
    logo_url: str
    name: str
    post_slug: str
    publication_description: str
    publication_name: str
    publication_url: str
    published_at: str
    publisher_name: str
    reading_time_minutes: int
    rss_url: str
    tags: list[str]
    title: str
    updated_at: str
    url: str


class GithubProviderData(TypedDict, total=False):
    account_type: str
    followers: int
    fork_count: int
    full_name: str
    github_contribution_graph: str
    name: str
    owner: str
    public_members: int
    public_repos: int
    pushed_at: str
    star_count: int
    username: str
    uses_custom_open_graph_image: bool


class GooglePlayProviderData(TypedDict, total=False):
    app_name: str
    category: str
    content_rating: str
    developer_name: str
    developer_url: str
    operating_system: str
    package_name: str
    price: float | str | None
    price_currency: str
    rating: float
    rating_count: int


class GumroadProviderDataProductsItem(TypedDict, total=False):
    product_id: str | int | None
    product_name: str | None
    product_slug: str | None
    product_url: str | None
    price_cents: float | None
    currency: str | None


class GumroadProviderData(TypedDict, total=False):
    bio: str | None
    created_at: str | None
    creator_handle: str | None
    creator_id: str | int | None
    currency: str | None
    description: str
    display_name: str | None
    image_url: str | None
    is_pay_what_you_want: bool
    is_recurring: bool
    is_verified: bool
    price: float | None
    price_cents: float | None
    price_formatted: str | None
    product_count: int
    product_id: str | int | None
    product_name: str | None
    product_slug: str | None
    product_type: str | None
    product_url: str | None
    products: list[GumroadProviderDataProductsItem]
    profile_image_url: str | None
    profile_url: str | None
    seller_avatar_url: str | None
    seller_name: str | None
    seller_url: str | None
    twitter_handle: str | None
    updated_at: str | None


class HashnodeProviderData(TypedDict, total=False):
    author_name: str
    author_username: str
    bio: str
    description: str
    display_name: str
    image_url: str
    logo_url: str
    modified_at: str
    owner_name: str
    profile_image_url: str
    profile_url: str
    publication_name: str
    publication_url: str
    published_at: str
    slug: str
    social_links: list[str]
    title: str
    username: str


class InstagramProviderDataRecentPostsItem(TypedDict, total=False):
    shortcode: str
    permalink: str
    thumbnail_url: str


class InstagramProviderData(TypedDict, total=False):
    caption: str
    comment_count: int
    follower_count: int
    following_count: int
    like_count: int
    post_count: int
    recent_posts: list[InstagramProviderDataRecentPostsItem]
    shortcode: str
    username: str


class KoFiProviderData(TypedDict, total=False):
    bio: str
    creator_handle: str
    display_name: str
    profile_image_url: str
    support_url: str
    supporter_count: int
    supporter_count_approximate: bool
    supporter_count_text: str


class LinkedinProviderData(TypedDict, total=False):
    bio: str
    company_name: str
    description: str
    followers_count: int
    full_name: str
    headline: str
    location: str
    logo_url: str
    organization_slug: str
    person_slug: str
    profile_image_url: str
    website_url: str


class MediumProviderDataItemsItem(TypedDict, total=False):
    title: str
    url: str
    published_at: str
    author_name: str
    summary: str
    image_url: str
    tags: list[str]


class MediumProviderDataStoriesItem(TypedDict, total=False):
    title: str
    url: str
    published_at: str
    author_name: str
    summary: str
    image_url: str
    tags: list[str]


class MediumProviderData(TypedDict, total=False):
    author_name: str
    author_url: str
    description: str
    display_name: str
    feed_url: str
    handle: str
    image_url: str
    item_count: int
    items: list[MediumProviderDataItemsItem]
    permalink: str
    publication_description: str
    publication_image_url: str
    publication_name: str
    publication_url: str
    published_at: str
    slug: str
    stories: list[MediumProviderDataStoriesItem]
    story_count: int
    summary: str
    tags: list[str]
    title: str
    url: str


class NoteProviderData(TypedDict, total=False):
    article_count: int
    author_name: str
    author_username: str
    bio: str
    comment_count: int
    creator_id: str
    description: str
    display_name: str
    external_links: list[str]
    follower_count: int
    following_count: int
    header_image_url: str
    image_url: str
    is_official: bool
    is_published: bool
    note_id: str
    profile_image_url: str
    published_at: str
    slug: str
    title: str
    username: str


class PatreonProviderData(TypedDict, total=False):
    about: str
    creator_handle: str
    creator_name: str
    creator_url: str
    description: str
    image_url: str
    modified_at: str
    post_id: str
    profile_image_url: str
    published_at: str
    social_links: list[str]
    title: str


class PinterestProviderData(TypedDict, total=False):
    author_name: str
    author_url: str
    description: str
    embed_text: str
    height: int
    pin_id: str
    resolved_url: str
    resource_type: str
    thumbnail_url: str
    title: str
    width: int


class ProductHuntProviderDataMakersVariant1Item(TypedDict, total=False):
    name: str | None
    username: str | None
    url: str | None
    profile_image: str | None


class ProductHuntProviderDataThumbnailVariant1(TypedDict, total=False):
    type: str | None
    url: str | None


class ProductHuntProviderData(TypedDict, total=False):
    comments_count: int | None
    created_at: str | None
    description: str | None
    followers_count: int | None
    following_count: int | None
    headline: str | None
    id: str | None
    is_maker: bool | None
    makers: list[ProductHuntProviderDataMakersVariant1Item] | None
    name: str | None
    profile_image: str | None
    reviews_count: int | None
    reviews_rating: float | None
    slug: str | None
    tagline: str | None
    thumbnail: ProductHuntProviderDataThumbnailVariant1 | None
    twitter_username: str | None
    url: str | None
    username: str | None
    votes_count: int | None
    website: str | None
    website_url: str | None


class RedditProviderData(TypedDict, total=False):
    author_name: str
    embed_html: str
    height: int
    post_id: str
    thumbnail_url: str
    title: str
    width: int


class RssProviderData(TypedDict, total=False):
    pass


class SoopProviderData(TypedDict, total=False):
    favorite_count: int
    profile_image: str
    profile_text: str
    station_name: str
    station_no: str
    station_title: str
    user_id: str
    user_name: str


class SoundcloudProviderDataEmbed(TypedDict, total=False):
    author_name: str
    author_url: str
    height: int
    player_url: str
    thumbnail_url: str
    width: int


class SoundcloudProviderDataTracksItem(TypedDict, total=False):
    artist_name: str
    artist_url: str
    artwork_url: str
    duration_ms: int
    genre: str
    likes_count: int
    permalink_url: str
    playback_count: int
    resource_id: str
    title: str


class SoundcloudProviderData(TypedDict, total=False):
    artist_avatar_url: str
    artist_name: str
    artist_url: str
    artwork_url: str
    avatar_url: str
    city: str
    comment_count: int
    comments_count: int
    country_code: str
    created_at: str
    description: str
    display_name: str
    download_count: int
    duration_ms: int
    embed: SoundcloudProviderDataEmbed
    followers_count: int
    followings_count: int
    full_name: str
    genre: str
    is_album: bool
    isrc: str
    last_modified: str
    license: str
    likes_count: int
    owner_avatar_url: str
    owner_name: str
    owner_url: str
    permalink_url: str
    playback_count: int
    playlist_count: int
    profile_url: str
    release_date: str
    reposts_count: int
    resource_id: str
    resource_type: str
    sharing: str
    tag_list: str
    title: str
    track_count: int
    tracks: list[SoundcloudProviderDataTracksItem]
    urn: str
    username: str
    verified: bool


class SpotifyProviderDataPreview(TypedDict, total=False):
    date: str
    title: str
    type: str
    track: str
    description: str
    artist: str
    image: str
    audio: str
    link: str
    embed: str


class SpotifyProviderDataTracksItem(TypedDict, total=False):
    artist: str
    duration: float
    name: str
    preview_url: str
    uri: str


class SpotifyProviderData(TypedDict, total=False):
    embed_url: str
    monthly_listeners_count: int
    monthly_listeners_count_approximate: bool
    monthly_listeners_text: str
    open_url: str
    preview: SpotifyProviderDataPreview
    resource_id: str
    resource_type: str
    spotify_uri: str
    tracks: list[SpotifyProviderDataTracksItem]


class SubstackProviderDataAuthorsItem(TypedDict, total=False):
    name: str
    handle: str
    profile_url: str


class SubstackProviderDataItemsItem(TypedDict, total=False):
    title: str
    url: str
    published_at: str
    author: str
    summary: str


class SubstackProviderDataPublicationsItem(TypedDict, total=False):
    name: str
    url: str
    description: str


class SubstackProviderData(TypedDict, total=False):
    audience: str
    authors: list[SubstackProviderDataAuthorsItem]
    display_name: str
    feed_url: str
    handle: str
    item_count: int
    items: list[SubstackProviderDataItemsItem]
    name: str
    permalink: str
    post_id: str
    post_type: str
    profile_url: str
    publication_description: str
    publication_image_url: str
    publication_name: str
    publication_url: str
    publications: list[SubstackProviderDataPublicationsItem]
    published_at: str
    slug: str
    subscribe_url: str
    subtitle: str


class ThreadsProviderData(TypedDict, total=False):
    follower_count: int
    follower_count_approximate: bool
    like_count: int
    permalink: str
    post_id: str
    profile_url: str
    text: str
    username: str


class TiktokProviderData(TypedDict, total=False):
    avatar_url: str
    bio: str
    follower_count: int
    username: str
    video_id: str
    view_count: int


class TwitchProviderData(TypedDict, total=False):
    display_name: str
    follower_count: int
    image_url: str
    login: str
    thumbnail_url: str
    user_id: str
    user_login: str
    video_id: str
    view_count: int


class XProviderDataEntitiesHashtagsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataEntitiesUrlsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataEntitiesUserMentionsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataEntitiesSymbolsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataEntitiesMediaItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataEntities(TypedDict, total=False):
    hashtags: list[XProviderDataEntitiesHashtagsItem]
    urls: list[XProviderDataEntitiesUrlsItem]
    user_mentions: list[XProviderDataEntitiesUserMentionsItem]
    symbols: list[XProviderDataEntitiesSymbolsItem]
    media: list[XProviderDataEntitiesMediaItem]


class XProviderDataMediaDetailsItemOriginalInfo(TypedDict, total=False):
    width: float
    height: float


class XProviderDataMediaDetailsItemVideoInfoVariantsItem(TypedDict, total=False):
    url: str
    content_type: str
    bitrate: float


class XProviderDataMediaDetailsItemVideoInfo(TypedDict, total=False):
    variants: list[XProviderDataMediaDetailsItemVideoInfoVariantsItem]


class XProviderDataMediaDetailsItem(TypedDict, total=False):
    media_url_https: str
    type: str
    ext_alt_text: str
    original_info: XProviderDataMediaDetailsItemOriginalInfo
    video_info: XProviderDataMediaDetailsItemVideoInfo


class XProviderDataNoteTweet(TypedDict, total=False):
    id: str


class XProviderDataQuotedTweetEntitiesHashtagsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataQuotedTweetEntitiesUrlsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataQuotedTweetEntitiesUserMentionsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataQuotedTweetEntitiesSymbolsItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataQuotedTweetEntitiesMediaItem(TypedDict, total=False):
    indices: list[int]
    text: str
    expanded_url: str
    display_url: str
    screen_name: str


class XProviderDataQuotedTweetEntities(TypedDict, total=False):
    hashtags: list[XProviderDataQuotedTweetEntitiesHashtagsItem]
    urls: list[XProviderDataQuotedTweetEntitiesUrlsItem]
    user_mentions: list[XProviderDataQuotedTweetEntitiesUserMentionsItem]
    symbols: list[XProviderDataQuotedTweetEntitiesSymbolsItem]
    media: list[XProviderDataQuotedTweetEntitiesMediaItem]


class XProviderDataQuotedTweetUserHighlightedLabelBadge(TypedDict, total=False):
    url: str


class XProviderDataQuotedTweetUserHighlightedLabel(TypedDict, total=False):
    description: str
    badge: XProviderDataQuotedTweetUserHighlightedLabelBadge


class XProviderDataQuotedTweetUser(TypedDict, total=False):
    id_str: str
    name: str
    profile_image_url_https: str
    profile_image_shape: str
    screen_name: str
    verified: bool
    verified_type: str
    is_blue_verified: bool
    highlighted_label: XProviderDataQuotedTweetUserHighlightedLabel


class XProviderDataQuotedTweetMediaDetailsItemOriginalInfo(TypedDict, total=False):
    width: float
    height: float


class XProviderDataQuotedTweetMediaDetailsItemVideoInfoVariantsItem(
    TypedDict, total=False
):
    url: str
    content_type: str
    bitrate: float


class XProviderDataQuotedTweetMediaDetailsItemVideoInfo(TypedDict, total=False):
    variants: list[XProviderDataQuotedTweetMediaDetailsItemVideoInfoVariantsItem]


class XProviderDataQuotedTweetMediaDetailsItem(TypedDict, total=False):
    media_url_https: str
    type: str
    ext_alt_text: str
    original_info: XProviderDataQuotedTweetMediaDetailsItemOriginalInfo
    video_info: XProviderDataQuotedTweetMediaDetailsItemVideoInfo


class XProviderDataQuotedTweet(TypedDict, total=False):
    id_str: str
    text: str
    lang: str
    display_text_range: list[int]
    entities: XProviderDataQuotedTweetEntities
    user: XProviderDataQuotedTweetUser
    media_details: list[XProviderDataQuotedTweetMediaDetailsItem]


class XProviderDataUserHighlightedLabelBadge(TypedDict, total=False):
    url: str


class XProviderDataUserHighlightedLabel(TypedDict, total=False):
    description: str
    badge: XProviderDataUserHighlightedLabelBadge


class XProviderDataUser(TypedDict, total=False):
    id_str: str
    name: str
    profile_image_url_https: str
    profile_image_shape: str
    screen_name: str
    verified: bool
    verified_type: str
    is_blue_verified: bool
    highlighted_label: XProviderDataUserHighlightedLabel


class XProviderData(TypedDict, total=False):
    created_at: str
    display_text_range: list[int]
    entities: XProviderDataEntities
    favorite_count: float
    conversation_count: float
    follower_count: int
    follower_count_approximate: bool
    id_str: str
    in_reply_to_screen_name: str
    in_reply_to_status_id_str: str
    lang: str
    media_details: list[XProviderDataMediaDetailsItem]
    note_tweet: XProviderDataNoteTweet
    quoted_tweet: XProviderDataQuotedTweet
    text: str
    user: XProviderDataUser


class YoutubeProviderData(TypedDict, total=False):
    channel_id: str
    channel_image_url: str
    channel_title: str
    recent_video_thumbnail_urls: list[str]
    subscriber_count: int
    view_count: int
    video_id: str


class YoutubeMusicProviderData(TypedDict, total=False):
    album_id: str
    album_image_url: str
    artist_id: str
    artist_image_url: str
    artist_name: str
    channel_avatar_url: str
    channel_id: str
    channel_image_url: str
    like_count: int
    monthly_audience_count: int
    monthly_audience_count_approximate: bool
    monthly_audience_text: str
    owner_image_url: str
    owner_name: str
    playlist_id: str
    playlist_image_url: str
    playlist_title: str
    subscriber_count: int
    subscriber_count_approximate: bool
    total_duration_approximate: str
    total_duration_seconds: int
    track_count: int
    video_id: str
    video_image_url: str
    view_count: int
    year: int


class ProviderDataByProvider(TypedDict):
    generic: GenericProviderData
    apple_music: AppleMusicProviderData
    app_store: AppStoreProviderData
    behance: BehanceProviderData
    buy_me_a_coffee: BuyMeACoffeeProviderData
    chzzk: ChzzkProviderData
    discord: DiscordProviderData
    dribbble: DribbbleProviderData
    facebook: FacebookProviderData
    figma: FigmaProviderData
    ghost: GhostProviderData
    github: GithubProviderData
    google_play: GooglePlayProviderData
    gumroad: GumroadProviderData
    hashnode: HashnodeProviderData
    instagram: InstagramProviderData
    ko_fi: KoFiProviderData
    linkedin: LinkedinProviderData
    medium: MediumProviderData
    note: NoteProviderData
    patreon: PatreonProviderData
    pinterest: PinterestProviderData
    product_hunt: ProductHuntProviderData
    reddit: RedditProviderData
    rss: RssProviderData
    soop: SoopProviderData
    soundcloud: SoundcloudProviderData
    spotify: SpotifyProviderData
    substack: SubstackProviderData
    threads: ThreadsProviderData
    tiktok: TiktokProviderData
    twitch: TwitchProviderData
    x: XProviderData
    youtube: YoutubeProviderData
    youtube_music: YoutubeMusicProviderData


ProviderData: TypeAlias = (
    GenericProviderData
    | AppleMusicProviderData
    | AppStoreProviderData
    | BehanceProviderData
    | BuyMeACoffeeProviderData
    | ChzzkProviderData
    | DiscordProviderData
    | DribbbleProviderData
    | FacebookProviderData
    | FigmaProviderData
    | GhostProviderData
    | GithubProviderData
    | GooglePlayProviderData
    | GumroadProviderData
    | HashnodeProviderData
    | InstagramProviderData
    | KoFiProviderData
    | LinkedinProviderData
    | MediumProviderData
    | NoteProviderData
    | PatreonProviderData
    | PinterestProviderData
    | ProductHuntProviderData
    | RedditProviderData
    | RssProviderData
    | SoopProviderData
    | SoundcloudProviderData
    | SpotifyProviderData
    | SubstackProviderData
    | ThreadsProviderData
    | TiktokProviderData
    | TwitchProviderData
    | XProviderData
    | YoutubeProviderData
    | YoutubeMusicProviderData
)
