import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, string } from "./shared";

export const pinterestProvider = {
  targetRules: {
    provider: "pinterest",
    hosts: ["pinterest.com", "www.pinterest.com", "pin.it"],
    hostParam: null,
    targets: [
      {
        target: "pin",
        matchAny: false,
        rules: [
          {
            pathPattern: "/pin/([^/]+)/?",
            captureNames: ["pin_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["pinterest.com", "www.pinterest.com"],
            staticParams: {},
          },
        ],
      },
      {
        target: "profile",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/_created/?",
            captureNames: ["username"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {
              view: "created",
            },
          },
          {
            pathPattern: "/([^/]+)/_saved/?",
            captureNames: ["username"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {
              view: "saved",
            },
          },
          {
            pathPattern: "/([^/]+)/pins/?",
            captureNames: ["username"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {
              view: "pins",
            },
          },
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["username"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["pinterest.com", "www.pinterest.com"],
            staticParams: {},
          },
        ],
      },
      {
        target: "board",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/([^/]+)/?",
            captureNames: ["username", "board"],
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
        target: "short_link",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["short_code"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["pin.it"],
            staticParams: {},
          },
        ],
      },
    ],
    defaultTarget: "webpage",
  },
  providerDataSchema: Type.Object(
    {
      author_name: string,
      author_url: string,
      description: string,
      embed_text: string,
      height: integer,
      pin_id: string,
      resolved_url: string,
      resource_type: string,
      thumbnail_url: string,
      title: string,
      width: integer,
    },
    { additionalProperties: false },
  ),
  look: {
    action: { label: "Open", bg: "#e60023", text: "#ffffff" },
    targets: {
      profile: { action: { label: "Follow", bg: "#e60023", text: "#ffffff" } },
      pin: { action: { label: "View", bg: "#e60023", text: "#ffffff" } },
      board: { action: { label: "View", bg: "#e60023", text: "#ffffff" } },
    },
  },
} as const satisfies ProviderDefinition;
