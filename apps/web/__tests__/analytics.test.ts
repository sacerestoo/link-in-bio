import { afterEach, describe, expect, it, vi } from "vite-plus/test";

function installBrowser(
  origin = "https://foundly.cc",
  allowCookieWrites = true,
) {
  const appended: HTMLScriptElement[] = [];
  const cookies: string[] = [];
  const storedCookies = new Map<string, string>();
  const storage = new Map<string, string>();
  const browser = {
    location: { origin, protocol: new URL(origin).protocol },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      removeItem: (key: string) => storage.delete(key),
    },
    dataLayer: [] as IArguments[],
    "ga-disable-G-ABC123": undefined as boolean | undefined,
  };
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", {
    createElement: vi.fn(() => ({})),
    head: { appendChild: (script: HTMLScriptElement) => appended.push(script) },
    get cookie() {
      return [...storedCookies.values()].join("; ");
    },
    set cookie(value: string) {
      cookies.push(value);
      if (!allowCookieWrites) return;
      const pair = value.split(";", 1)[0] ?? "";
      const name = pair.split("=", 1)[0] ?? "";
      if (value.includes("Max-Age=0")) storedCookies.delete(name);
      else storedCookies.set(name, pair);
    },
  });
  return { appended, browser, cookies, storage };
}
const loadAnalytics = () => import("@/features/app-shell/analytics");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("GA4 consent", () => {
  it("does nothing on SSR or in browsers without an opt-in", async () => {
    const analytics = await loadAnalytics();
    expect(analytics.readAnalyticsConsent()).toBeNull();
    expect(() => {
      analytics.updateGoogleAnalytics("G-ABC123", "allow", "/");
    }).not.toThrow();

    const { appended, browser, cookies } = installBrowser();
    analytics.updateGoogleAnalytics("G-ABC123", null, "/");
    expect(appended).toEqual([]);
    expect(browser.dataLayer).toEqual([]);
    expect(cookies).toEqual([]);
    analytics.updateGoogleAnalytics("G-ABC123", "deny", "/");
    expect(cookies).toHaveLength(4);
    expect(appended).toEqual([]);
    expect(browser.dataLayer).toEqual([]);
  });

  it("loads once, counts actual page navigations, and omits private URL values", async () => {
    const { appended, browser } = installBrowser();
    const analytics = await loadAnalytics();
    analytics.storeAnalyticsConsent("allow");
    expect(analytics.readAnalyticsConsent()).toBe("allow");

    for (const path of [
      "/api/auth/callback/google?code=sensitive",
      "/private-handle?secret=token#fragment",
      "/private-handle/?tab=other",
      "/blog/sensitive-slug",
      "/reset-password?token=sensitive",
    ])
      analytics.updateGoogleAnalytics("G-ABC123", "allow", path);

    expect(appended).toHaveLength(1);
    expect(appended[0]).toMatchObject({
      async: true,
      referrerPolicy: "no-referrer",
    });
    expect(
      browser.dataLayer.map((entry) => Array.from<unknown>(entry)),
    ).toEqual([
      [
        "consent",
        "default",
        {
          analytics_storage: "granted",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        },
      ],
      ["js", expect.any(Date)],
      [
        "config",
        "G-ABC123",
        expect.objectContaining({
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        }),
      ],
      [
        "event",
        "page_view",
        {
          page_location: "https://foundly.cc/profile",
          page_title: "Foundly",
          page_referrer: "https://foundly.cc",
          send_to: "G-ABC123",
        },
      ],
      [
        "event",
        "page_view",
        expect.objectContaining({
          page_location: "https://foundly.cc/blog/article",
        }),
      ],
    ]);
  });
});

describe("GA4 privacy controls", () => {
  it("disables further GA requests and expires only GA cookies on revocation", async () => {
    const { appended, browser, cookies } = installBrowser();
    const analytics = await loadAnalytics();
    analytics.updateGoogleAnalytics("G-ABC123", "allow", "/");
    const queued = browser.dataLayer.length;
    analytics.storeAnalyticsConsent("deny");
    analytics.updateGoogleAnalytics("G-ABC123", "deny", "/settings");
    expect(analytics.readAnalyticsConsent()).toBe("deny");
    expect(browser["ga-disable-G-ABC123"]).toBe(true);
    expect(browser.dataLayer).toHaveLength(queued);
    expect(cookies).toEqual([
      "foundly_analytics_consent=deny; Max-Age=15552000; Path=/; SameSite=Lax; Secure",
      "_ga=; Max-Age=0; Path=/; Secure",
      "_ga=; Max-Age=0; Path=/; Secure; Domain=foundly.cc",
      "_ga_ABC123=; Max-Age=0; Path=/; Secure",
      "_ga_ABC123=; Max-Age=0; Path=/; Secure; Domain=foundly.cc",
    ]);
    analytics.updateGoogleAnalytics("G-ABC123", "allow", "/settings");
    expect(appended).toHaveLength(1);
    expect(browser["ga-disable-G-ABC123"]).toBe(false);
    expect(browser.dataLayer).toHaveLength(queued + 1);
  });

  it("doesn't load in staging even with opt-in and a measurement ID", async () => {
    const { appended, browser } = installBrowser("https://staging.foundly.cc");
    const analytics = await loadAnalytics();
    analytics.updateGoogleAnalytics("G-ABC123", "allow", "/");
    expect(appended).toEqual([]);
    expect(browser.dataLayer).toEqual([]);
  });

  it("moves earlier choices into a host-only preference cookie without overriding a newer choice", async () => {
    const { cookies, storage } = installBrowser();
    const analytics = await loadAnalytics();
    const legacy = "foundly:analytics-consent:v1";
    storage.set(legacy, "allow");
    expect(analytics.readAnalyticsConsent()).toBe("allow");
    analytics.migrateLegacyAnalyticsConsent();
    expect(storage.has(legacy)).toBe(false);
    expect(cookies).toEqual([
      "foundly_analytics_consent=allow; Max-Age=15552000; Path=/; SameSite=Lax; Secure",
    ]);

    analytics.storeAnalyticsConsent("deny");
    storage.set(legacy, "allow");
    analytics.migrateLegacyAnalyticsConsent();
    expect(storage.has(legacy)).toBe(false);
    expect(analytics.readAnalyticsConsent()).toBe("deny");
    expect(cookies).toHaveLength(2);
  });

  it("honors the current choice when cookies and browser storage are unavailable", async () => {
    const { browser } = installBrowser("https://foundly.cc", false);
    Object.defineProperty(browser, "localStorage", {
      get: () => {
        throw new Error("storage unavailable");
      },
    });
    const analytics = await loadAnalytics();
    expect(analytics.readAnalyticsConsent()).toBeNull();
    expect(() => {
      analytics.storeAnalyticsConsent("allow");
    }).not.toThrow();
    expect(analytics.readAnalyticsConsent()).toBe("allow");
  });
});
