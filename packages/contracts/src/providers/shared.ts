import { Type } from "typebox";

// Emitted scalar string fields without a value are represented as null.
export const string = Type.Optional(Type.Union([Type.String(), Type.Null()]));
export const integer = Type.Optional(Type.Integer());
export const number = Type.Optional(Type.Number());
export const boolean = Type.Optional(Type.Boolean());
export const stringArray = Type.Optional(Type.Array(Type.String()));
export const nullableString = Type.Optional(
  Type.Union([Type.String(), Type.Null()]),
);
export const nullableInteger = Type.Optional(
  Type.Union([Type.Integer(), Type.Null()]),
);
export const nullableNumber = Type.Optional(
  Type.Union([Type.Number(), Type.Null()]),
);
export const nullableBoolean = Type.Optional(
  Type.Union([Type.Boolean(), Type.Null()]),
);
export const nullableId = Type.Optional(
  Type.Union([Type.String(), Type.Integer(), Type.Null()]),
);

export const appleMusicTrackSchema = Type.Object(
  {
    song_id: string,
    song_name: string,
    song_url: string,
    duration: string,
  },
  { additionalProperties: false },
);

export const soundCloudTrackSchema = Type.Object(
  {
    artist_name: string,
    artist_url: string,
    artwork_url: string,
    duration_ms: integer,
    genre: string,
    likes_count: integer,
    permalink_url: string,
    playback_count: integer,
    resource_id: string,
    title: string,
  },
  { additionalProperties: false },
);

export const soundCloudEmbedSchema = Type.Object(
  {
    author_name: string,
    author_url: string,
    height: integer,
    player_url: string,
    thumbnail_url: string,
    width: Type.Optional(
      Type.Union([Type.Integer(), Type.String({ pattern: "^[0-9]+%$" })]),
    ),
  },
  { additionalProperties: false },
);

export const spotifyPreviewSchema = Type.Object(
  {
    date: string,
    title: string,
    type: string,
    track: string,
    description: string,
    artist: string,
    image: string,
    audio: string,
    link: string,
    embed: string,
  },
  { additionalProperties: false },
);

export const spotifyTrackSchema = Type.Object(
  {
    artist: string,
    duration: number,
    name: string,
    preview_url: string,
    uri: string,
  },
  { additionalProperties: false },
);

export const ghostAuthorSchema = Type.Object(
  { name: string, url: string },
  { additionalProperties: false },
);

export const gumroadProductSchema = Type.Object(
  {
    product_id: nullableId,
    product_name: nullableString,
    product_slug: nullableString,
    product_url: nullableString,
    price_cents: nullableNumber,
    currency: nullableString,
  },
  { additionalProperties: false },
);

export const instagramRecentPostSchema = Type.Object(
  {
    shortcode: string,
    permalink: string,
    thumbnail_url: string,
  },
  { additionalProperties: false },
);

export const xRecentPostSchema = Type.Object(
  {
    id_str: string,
    permalink: string,
    thumbnail_url: string,
  },
  { additionalProperties: false },
);

export const mediumFeedItemSchema = Type.Object(
  {
    title: string,
    url: string,
    published_at: string,
    author_name: string,
    summary: string,
    image_url: string,
    tags: stringArray,
  },
  { additionalProperties: false },
);

export const productHuntMakerSchema = Type.Object(
  {
    name: nullableString,
    username: nullableString,
    url: nullableString,
    profile_image: nullableString,
  },
  { additionalProperties: false },
);

export const productHuntThumbnailSchema = Type.Object(
  { type: nullableString, url: nullableString },
  { additionalProperties: false },
);

export const substackAuthorSchema = Type.Object(
  { name: string, handle: string, profile_url: string },
  { additionalProperties: false },
);

export const substackFeedItemSchema = Type.Object(
  {
    title: string,
    url: string,
    published_at: string,
    author: string,
    summary: string,
  },
  { additionalProperties: false },
);

export const substackPublicationSchema = Type.Object(
  { name: string, url: string, description: string },
  { additionalProperties: false },
);

const xEntitySchema = Type.Object(
  {
    indices: Type.Optional(Type.Array(Type.Integer())),
    text: string,
    expanded_url: string,
    display_url: string,
    screen_name: string,
  },
  { additionalProperties: false },
);

export const xEntitiesSchema = Type.Object(
  {
    hashtags: Type.Optional(Type.Array(xEntitySchema)),
    urls: Type.Optional(Type.Array(xEntitySchema)),
    user_mentions: Type.Optional(Type.Array(xEntitySchema)),
    symbols: Type.Optional(Type.Array(xEntitySchema)),
    media: Type.Optional(Type.Array(xEntitySchema)),
  },
  { additionalProperties: false },
);

const xTweetUserSchema = Type.Object(
  {
    id_str: string,
    name: string,
    profile_image_url_https: string,
    profile_image_shape: string,
    screen_name: string,
    verified: boolean,
    verified_type: string,
    is_blue_verified: boolean,
    highlighted_label: Type.Optional(
      Type.Object(
        {
          description: string,
          badge: Type.Optional(
            Type.Object({ url: string }, { additionalProperties: false }),
          ),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

const xMediaDetailSchema = Type.Object(
  {
    media_url_https: string,
    type: string,
    ext_alt_text: string,
    original_info: Type.Optional(
      Type.Object(
        { width: number, height: number },
        { additionalProperties: false },
      ),
    ),
    video_info: Type.Optional(
      Type.Object(
        {
          variants: Type.Optional(
            Type.Array(
              Type.Object(
                { url: string, content_type: string, bitrate: number },
                { additionalProperties: false },
              ),
            ),
          ),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

export const xMediaDetailsSchema = Type.Array(xMediaDetailSchema);

export const xQuotedTweetSchema = Type.Object(
  {
    id_str: string,
    text: string,
    lang: string,
    display_text_range: Type.Optional(Type.Array(Type.Integer())),
    entities: xEntitiesSchema,
    user: xTweetUserSchema,
    media_details: xMediaDetailsSchema,
  },
  { additionalProperties: false },
);

export const xNoteTweetSchema = Type.Object(
  { id: string },
  { additionalProperties: false },
);

export const xProviderUserSchema = xTweetUserSchema;

export const emptyProviderDataSchema = Type.Object(
  {},
  { additionalProperties: false },
);
