# Generated from packages/contracts/src/provider-data.ts. Do not edit.
from __future__ import annotations

from typing import TypeAlias, TypedDict


class GenericProviderData(TypedDict, total=False):
    pass


class AppleMusicProviderDataTracksItem(TypedDict, total=False):
    song_id: str | None
    song_name: str | None
    song_url: str | None
    duration: str | None


class AppleMusicProviderData(TypedDict, total=False):
    album_id: str | None
    album_name: str | None
    album_url: str | None
    artist_id: str | None
    artist_name: str | None
    artist_url: str | None
    description: str | None
    duration: str | None
    image_url: str | None
    playlist_id: str | None
    playlist_name: str | None
    playlist_url: str | None
    preview_url: str | None
    release_date: str | None
    song_id: str | None
    song_name: str | None
    song_url: str | None
    track_count: int
    tracks: list[AppleMusicProviderDataTracksItem]


class AppStoreProviderData(TypedDict, total=False):
    app_id: int
    app_name: str | None
    bundle_id: str | None
    category: str | None
    content_rating: str | None
    currency: str | None
    current_version_release_date: str | None
    developer_name: str | None
    developer_url: str | None
    ipad_screenshots: list[str]
    minimum_os_version: str | None
    price: float | str | None
    price_formatted: str | None
    rating: float
    rating_count: int
    release_date: str | None
    screenshots: list[str]
    version: str | None


class BehanceProviderData(TypedDict, total=False):
    avatar_url: str | None
    bio: str | None
    description: str | None
    display_name: str | None
    follower_count: int
    image_urls: list[str]
    location: str | None
    modified_at: str | None
    occupation: str | None
    owner_name: str | None
    owner_url: str | None
    profile_url: str | None
    project_count: int
    project_id: str | None
    project_title: str | None
    project_url: str | None
    published_at: str | None
    tags: list[str]
    username: str | None


class BuyMeACoffeeProviderData(TypedDict, total=False):
    bio: str | None
    creator_handle: str | None
    display_name: str | None
    profile_image_url: str | None
    support_url: str | None
    supporter_count: int
    supporter_count_approximate: bool
    supporter_count_text: str | None
    tagline: str | None


class ChzzkProviderData(TypedDict, total=False):
    channel_id: str | None
    channel_image_url: str | None
    channel_name: str | None
    follower_count: int
    verified_mark: bool


class DiscordProviderData(TypedDict, total=False):
    approximate_member_count: int
    approximate_presence_count: int
    expires_at: str | None
    guild_banner_url: str | None
    guild_description: str | None
    guild_icon_url: str | None
    guild_name: str | None
    invite_code: str | None
    invite_url: str | None


class DribbbleProviderData(TypedDict, total=False):
    author_name: str | None
    bio: str | None
    display_name: str | None
    image_url: str | None
    profile_image_url: str | None
    published_at: str | None
    shot_id: str | None
    title: str | None
    username: str | None


class FacebookProviderData(TypedDict, total=False):
    author_image_url: str | None
    author_name: str | None
    author_url: str | None
    available: bool
    comment_count: int
    created_at: str | None
    description: str | None
    display_name: str | None
    follower_count: int
    image_url: str | None
    like_count: int
    permalink: str | None
    post_id: str | None
    profile_id: str | None
    profile_image_url: str | None
    profile_url: str | None
    reaction_count: int
    share_count: int
    talking_about_count: int
    text: str | None
    text_excerpt: str | None
    username: str | None


class FigmaProviderData(TypedDict, total=False):
    pass


class GhostProviderDataAuthorsItem(TypedDict, total=False):
    name: str | None
    url: str | None


class GhostProviderData(TypedDict, total=False):
    favicon_url: str | None
    author_name: str | None
    author_url: str | None
    authors: list[GhostProviderDataAuthorsItem]
    canonical_url: str | None
    content_api_used: bool
    content_html: str | None
    cover_image_url: str | None
    excerpt: str | None
    feature_image_url: str | None
    generator: str | None
    logo_url: str | None
    name: str | None
    post_slug: str | None
    publication_description: str | None
    publication_name: str | None
    publication_url: str | None
    published_at: str | None
    publisher_name: str | None
    reading_time_minutes: int
    rss_url: str | None
    tags: list[str]
    title: str | None
    updated_at: str | None
    url: str | None


class GithubProviderData(TypedDict, total=False):
    account_type: str | None
    followers: int
    fork_count: int
    full_name: str | None
    github_contribution_graph: str | None
    name: str | None
    owner: str | None
    public_members: int
    public_repos: int
    pushed_at: str | None
    star_count: int
    username: str | None
    uses_custom_open_graph_image: bool


class GooglePlayProviderData(TypedDict, total=False):
    app_name: str | None
    category: str | None
    content_rating: str | None
    developer_name: str | None
    developer_url: str | None
    operating_system: str | None
    package_name: str | None
    price: float | str | None
    price_currency: str | None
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
    description: str | None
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
    author_name: str | None
    author_username: str | None
    bio: str | None
    description: str | None
    display_name: str | None
    image_url: str | None
    logo_url: str | None
    modified_at: str | None
    owner_name: str | None
    profile_image_url: str | None
    profile_url: str | None
    publication_name: str | None
    publication_url: str | None
    published_at: str | None
    slug: str | None
    social_links: list[str]
    title: str | None
    username: str | None


class InstagramProviderDataRecentPostsItem(TypedDict, total=False):
    shortcode: str | None
    permalink: str | None
    thumbnail_url: str | None


class InstagramProviderData(TypedDict, total=False):
    comment_count_approximate: bool
    follower_count_approximate: bool
    like_count_approximate: bool
    post_count_approximate: bool
    caption: str | None
    comment_count: int
    follower_count: int
    following_count: int
    like_count: int
    post_count: int
    recent_posts: list[InstagramProviderDataRecentPostsItem]
    shortcode: str | None
    username: str | None


class KoFiProviderData(TypedDict, total=False):
    bio: str | None
    creator_handle: str | None
    display_name: str | None
    profile_image_url: str | None
    support_url: str | None
    supporter_count: int
    supporter_count_approximate: bool
    supporter_count_text: str | None


class LinkedinProviderData(TypedDict, total=False):
    bio: str | None
    company_name: str | None
    description: str | None
    followers_count: int
    full_name: str | None
    headline: str | None
    location: str | None
    logo_url: str | None
    organization_slug: str | None
    person_slug: str | None
    profile_image_url: str | None
    website_url: str | None


class MediumProviderDataItemsItem(TypedDict, total=False):
    title: str | None
    url: str | None
    published_at: str | None
    author_name: str | None
    summary: str | None
    image_url: str | None
    tags: list[str]


class MediumProviderDataStoriesItem(TypedDict, total=False):
    title: str | None
    url: str | None
    published_at: str | None
    author_name: str | None
    summary: str | None
    image_url: str | None
    tags: list[str]


class MediumProviderData(TypedDict, total=False):
    author_name: str | None
    author_url: str | None
    description: str | None
    display_name: str | None
    feed_url: str | None
    handle: str | None
    image_url: str | None
    item_count: int
    items: list[MediumProviderDataItemsItem]
    permalink: str | None
    publication_description: str | None
    publication_image_url: str | None
    publication_name: str | None
    publication_url: str | None
    published_at: str | None
    slug: str | None
    stories: list[MediumProviderDataStoriesItem]
    story_count: int
    summary: str | None
    tags: list[str]
    title: str | None
    url: str | None


class NoteProviderData(TypedDict, total=False):
    article_count: int
    author_name: str | None
    author_username: str | None
    bio: str | None
    comment_count: int
    creator_id: str | None
    description: str | None
    display_name: str | None
    external_links: list[str]
    follower_count: int
    following_count: int
    header_image_url: str | None
    image_url: str | None
    is_official: bool
    is_published: bool
    note_id: str | None
    profile_image_url: str | None
    published_at: str | None
    slug: str | None
    title: str | None
    username: str | None


class PatreonProviderData(TypedDict, total=False):
    about: str | None
    creator_handle: str | None
    creator_name: str | None
    creator_url: str | None
    description: str | None
    image_url: str | None
    modified_at: str | None
    post_id: str | None
    profile_image_url: str | None
    published_at: str | None
    social_links: list[str]
    title: str | None


class PinterestProviderData(TypedDict, total=False):
    author_name: str | None
    author_url: str | None
    description: str | None
    embed_text: str | None
    height: int
    pin_id: str | None
    resolved_url: str | None
    resource_type: str | None
    thumbnail_url: str | None
    title: str | None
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
    author_url: str | None
    permalink: str | None
    subreddit: str | None
    author_name: str | None
    embed_html: str | None
    height: int
    post_id: str | None
    thumbnail_url: str | None
    title: str | None
    width: int


class RssProviderData(TypedDict, total=False):
    pass


class SoopProviderData(TypedDict, total=False):
    favorite_count: int
    profile_image: str | None
    profile_text: str | None
    station_name: str | None
    station_no: str | None
    station_title: str | None
    user_id: str | None
    user_name: str | None


class SoundcloudProviderDataEmbed(TypedDict, total=False):
    author_name: str | None
    author_url: str | None
    height: int
    player_url: str | None
    thumbnail_url: str | None
    width: int | str


class SoundcloudProviderDataTracksItem(TypedDict, total=False):
    artist_name: str | None
    artist_url: str | None
    artwork_url: str | None
    duration_ms: int
    genre: str | None
    likes_count: int
    permalink_url: str | None
    playback_count: int
    resource_id: str | None
    title: str | None


class SoundcloudProviderData(TypedDict, total=False):
    artist_avatar_url: str | None
    artist_name: str | None
    artist_url: str | None
    artwork_url: str | None
    avatar_url: str | None
    city: str | None
    comment_count: int
    comments_count: int
    country_code: str | None
    created_at: str | None
    description: str | None
    display_name: str | None
    download_count: int
    duration_ms: int
    embed: SoundcloudProviderDataEmbed
    followers_count: int
    followings_count: int
    full_name: str | None
    genre: str | None
    is_album: bool
    isrc: str | None
    last_modified: str | None
    license: str | None
    likes_count: int
    owner_avatar_url: str | None
    owner_name: str | None
    owner_url: str | None
    permalink_url: str | None
    playback_count: int
    playlist_count: int
    profile_url: str | None
    release_date: str | None
    reposts_count: int
    resource_id: str | None
    resource_type: str | None
    sharing: str | None
    tag_list: str | None
    title: str | None
    track_count: int
    tracks: list[SoundcloudProviderDataTracksItem]
    urn: str | None
    username: str | None
    verified: bool


class SpotifyProviderDataPreview(TypedDict, total=False):
    date: str | None
    title: str | None
    type: str | None
    track: str | None
    description: str | None
    artist: str | None
    image: str | None
    audio: str | None
    link: str | None
    embed: str | None


class SpotifyProviderDataTracksItem(TypedDict, total=False):
    artist: str | None
    duration: float
    name: str | None
    preview_url: str | None
    uri: str | None


class SpotifyProviderData(TypedDict, total=False):
    embed_url: str | None
    monthly_listeners_count: int
    monthly_listeners_count_approximate: bool
    monthly_listeners_text: str | None
    open_url: str | None
    preview: SpotifyProviderDataPreview
    resource_id: str | None
    resource_type: str | None
    spotify_uri: str | None
    tracks: list[SpotifyProviderDataTracksItem]


class SubstackProviderDataAuthorsItem(TypedDict, total=False):
    name: str | None
    handle: str | None
    profile_url: str | None


class SubstackProviderDataItemsItem(TypedDict, total=False):
    title: str | None
    url: str | None
    published_at: str | None
    author: str | None
    summary: str | None


class SubstackProviderDataPublicationsItem(TypedDict, total=False):
    name: str | None
    url: str | None
    description: str | None


class SubstackProviderData(TypedDict, total=False):
    bio: str | None
    profile_image_url: str | None
    audience: str | None
    authors: list[SubstackProviderDataAuthorsItem]
    display_name: str | None
    feed_url: str | None
    handle: str | None
    item_count: int
    items: list[SubstackProviderDataItemsItem]
    name: str | None
    permalink: str | None
    post_id: str | None
    post_type: str | None
    profile_url: str | None
    publication_description: str | None
    publication_image_url: str | None
    publication_name: str | None
    publication_url: str | None
    publications: list[SubstackProviderDataPublicationsItem]
    published_at: str | None
    slug: str | None
    subscribe_url: str | None
    subtitle: str | None


class ThreadsProviderData(TypedDict, total=False):
    follower_count: int
    follower_count_approximate: bool
    like_count: int
    permalink: str | None
    post_id: str | None
    profile_url: str | None
    text: str | None
    username: str | None


class TiktokProviderData(TypedDict, total=False):
    channel_id: str | None
    comment_count: int
    description: str | None
    display_name: str | None
    duration: float
    following_count: int
    heart_count: int
    like_count: int
    private_account: bool
    share_count: int
    thumbnail_url: str | None
    timestamp: float
    title: str | None
    upload_date: str | None
    user_id: str | None
    verified: bool
    video_count: int
    avatar_url: str | None
    bio: str | None
    follower_count: int
    username: str | None
    video_id: str | None
    view_count: int


class TwitchProviderData(TypedDict, total=False):
    display_name: str | None
    follower_count: int
    image_url: str | None
    login: str | None
    thumbnail_url: str | None
    user_id: str | None
    user_login: str | None
    video_id: str | None
    view_count: int


class XProviderDataEntitiesHashtagsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataEntitiesUrlsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataEntitiesUserMentionsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataEntitiesSymbolsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataEntitiesMediaItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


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
    url: str | None
    content_type: str | None
    bitrate: float


class XProviderDataMediaDetailsItemVideoInfo(TypedDict, total=False):
    variants: list[XProviderDataMediaDetailsItemVideoInfoVariantsItem]


class XProviderDataMediaDetailsItem(TypedDict, total=False):
    media_url_https: str | None
    type: str | None
    ext_alt_text: str | None
    original_info: XProviderDataMediaDetailsItemOriginalInfo
    video_info: XProviderDataMediaDetailsItemVideoInfo


class XProviderDataNoteTweet(TypedDict, total=False):
    id: str | None


class XProviderDataQuotedTweetEntitiesHashtagsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataQuotedTweetEntitiesUrlsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataQuotedTweetEntitiesUserMentionsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataQuotedTweetEntitiesSymbolsItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataQuotedTweetEntitiesMediaItem(TypedDict, total=False):
    indices: list[int]
    text: str | None
    expanded_url: str | None
    display_url: str | None
    screen_name: str | None


class XProviderDataQuotedTweetEntities(TypedDict, total=False):
    hashtags: list[XProviderDataQuotedTweetEntitiesHashtagsItem]
    urls: list[XProviderDataQuotedTweetEntitiesUrlsItem]
    user_mentions: list[XProviderDataQuotedTweetEntitiesUserMentionsItem]
    symbols: list[XProviderDataQuotedTweetEntitiesSymbolsItem]
    media: list[XProviderDataQuotedTweetEntitiesMediaItem]


class XProviderDataQuotedTweetUserHighlightedLabelBadge(TypedDict, total=False):
    url: str | None


class XProviderDataQuotedTweetUserHighlightedLabel(TypedDict, total=False):
    description: str | None
    badge: XProviderDataQuotedTweetUserHighlightedLabelBadge


class XProviderDataQuotedTweetUser(TypedDict, total=False):
    id_str: str | None
    name: str | None
    profile_image_url_https: str | None
    profile_image_shape: str | None
    screen_name: str | None
    verified: bool
    verified_type: str | None
    is_blue_verified: bool
    highlighted_label: XProviderDataQuotedTweetUserHighlightedLabel


class XProviderDataQuotedTweetMediaDetailsItemOriginalInfo(TypedDict, total=False):
    width: float
    height: float


class XProviderDataQuotedTweetMediaDetailsItemVideoInfoVariantsItem(
    TypedDict, total=False
):
    url: str | None
    content_type: str | None
    bitrate: float


class XProviderDataQuotedTweetMediaDetailsItemVideoInfo(TypedDict, total=False):
    variants: list[XProviderDataQuotedTweetMediaDetailsItemVideoInfoVariantsItem]


class XProviderDataQuotedTweetMediaDetailsItem(TypedDict, total=False):
    media_url_https: str | None
    type: str | None
    ext_alt_text: str | None
    original_info: XProviderDataQuotedTweetMediaDetailsItemOriginalInfo
    video_info: XProviderDataQuotedTweetMediaDetailsItemVideoInfo


class XProviderDataQuotedTweet(TypedDict, total=False):
    id_str: str | None
    text: str | None
    lang: str | None
    display_text_range: list[int]
    entities: XProviderDataQuotedTweetEntities
    user: XProviderDataQuotedTweetUser
    media_details: list[XProviderDataQuotedTweetMediaDetailsItem]


class XProviderDataRecentPostsItem(TypedDict, total=False):
    id_str: str | None
    permalink: str | None
    thumbnail_url: str | None


class XProviderDataUserHighlightedLabelBadge(TypedDict, total=False):
    url: str | None


class XProviderDataUserHighlightedLabel(TypedDict, total=False):
    description: str | None
    badge: XProviderDataUserHighlightedLabelBadge


class XProviderDataUser(TypedDict, total=False):
    id_str: str | None
    name: str | None
    profile_image_url_https: str | None
    profile_image_shape: str | None
    screen_name: str | None
    verified: bool
    verified_type: str | None
    is_blue_verified: bool
    highlighted_label: XProviderDataUserHighlightedLabel


class XProviderData(TypedDict, total=False):
    created_at: str | None
    display_text_range: list[int]
    entities: XProviderDataEntities
    favorite_count: float
    conversation_count: float
    follower_count: int
    follower_count_approximate: bool
    id_str: str | None
    in_reply_to_screen_name: str | None
    in_reply_to_status_id_str: str | None
    lang: str | None
    media_details: list[XProviderDataMediaDetailsItem]
    note_tweet: XProviderDataNoteTweet
    quoted_tweet: XProviderDataQuotedTweet
    recent_posts: list[XProviderDataRecentPostsItem]
    text: str | None
    user: XProviderDataUser


class YoutubeProviderData(TypedDict, total=False):
    category_id: str | None
    comment_count: int
    like_count: int
    published_at: str | None
    video_count: int
    channel_id: str | None
    channel_image_url: str | None
    channel_title: str | None
    recent_video_thumbnail_urls: list[str]
    subscriber_count: int
    view_count: int
    video_id: str | None


class YoutubeMusicProviderData(TypedDict, total=False):
    category_id: str | None
    channel_title: str | None
    comment_count: int
    published_at: str | None
    recent_video_thumbnail_urls: list[str]
    video_count: int
    album_id: str | None
    album_image_url: str | None
    artist_id: str | None
    artist_image_url: str | None
    artist_name: str | None
    channel_avatar_url: str | None
    channel_id: str | None
    channel_image_url: str | None
    like_count: int
    monthly_audience_count: int
    monthly_audience_count_approximate: bool
    monthly_audience_text: str | None
    owner_image_url: str | None
    owner_name: str | None
    playlist_id: str | None
    playlist_image_url: str | None
    playlist_title: str | None
    subscriber_count: int
    subscriber_count_approximate: bool
    total_duration_approximate: bool
    total_duration_seconds: int
    track_count: int
    video_id: str | None
    video_image_url: str | None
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
