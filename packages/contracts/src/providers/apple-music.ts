import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, string, appleMusicTrackSchema } from "./shared";

export const appleMusicProvider = {
  targetRules: {
    provider: "apple_music",
    hosts: ["music.apple.com"],
    hostParam: null,
    targets: [
      {
        target: "artist",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([a-z]{2}(?:-[a-z]{2})?)/artist/([^/]+)/([^/]+)/?",
            captureNames: ["country", "name", "artist_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
        ],
      },
      {
        target: "song",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([a-z]{2}(?:-[a-z]{2})?)/album/([^/]+)/([^/]+)/?",
            captureNames: ["country", "album_name", "album_id"],
            queryParameter: "i",
            queryParameterName: "song_id",
            queryParameterPattern: "\\d+",
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
          {
            pathPattern: "/([a-z]{2}(?:-[a-z]{2})?)/song/([^/]+)/([^/]+)/?",
            captureNames: ["country", "name", "song_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
        ],
      },
      {
        target: "album",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([a-z]{2}(?:-[a-z]{2})?)/album/([^/]+)/([^/]+)/?",
            captureNames: ["country", "name", "album_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
        ],
      },
      {
        target: "playlist",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([a-z]{2}(?:-[a-z]{2})?)/playlist/([^/]+)/([^/]+)/?",
            captureNames: ["country", "name", "playlist_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
        ],
      },
    ],
    defaultTarget: "webpage",
  },
  providerDataSchema: Type.Object(
    {
      album_id: string,
      album_name: string,
      album_url: string,
      artist_id: string,
      artist_name: string,
      artist_url: string,
      description: string,
      duration: string,
      image_url: string,
      playlist_id: string,
      playlist_name: string,
      playlist_url: string,
      preview_url: string,
      release_date: string,
      song_id: string,
      song_name: string,
      song_url: string,
      track_count: integer,
      tracks: Type.Optional(Type.Array(appleMusicTrackSchema)),
    },
    { additionalProperties: false },
  ),
  look: {},
} as const satisfies ProviderDefinition;
