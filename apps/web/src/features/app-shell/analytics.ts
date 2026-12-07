type AnalyticsConsent = "allow" | "deny";
type GoogleTag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: GoogleTag;
};

const consentKey = "foundly:analytics-consent:v1";
const productionOrigin = "https://foundly.cc";
const staticPages = new Set([
  "/",
  "/blog",
  "/changelog",
  "/privacy",
  "/terms",
  "/settings",
  "/settings/billing",
]);
const excludedPaths =
  /^\/(?:_?auth|api|v1|callback|verify(?:-email)?|verification|reset-password|forgot-password|email-verification|sign-in|sign-up|logout|sign-out|magic-link)(?:\/|$)/iu;
const grantedConsent = {
  analytics_storage: "granted",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};
const safePageDefaults = {
  page_title: "Foundly",
  page_referrer: productionOrigin,
};

let fallbackConsent: AnalyticsConsent | null = null;
let activeTag: { id: string; lastPath?: string } | undefined;

export const readAnalyticsConsent = (): AnalyticsConsent | null => {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(consentKey);
    return value === "allow" || value === "deny" ? value : fallbackConsent;
  } catch {
    return fallbackConsent;
  }
};

export const storeAnalyticsConsent = (choice: AnalyticsConsent): void => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(consentKey, choice);
    fallbackConsent = null;
  } catch {
    fallbackConsent = choice;
    // The current document still honors the choice when persistence is blocked.
  }
};

function analyticsPath(path: string): string | undefined {
  if (excludedPaths.test(path)) return undefined;
  if (staticPages.has(path)) return path;
  if (/^\/blog\/[^/]+$/u.test(path)) return "/blog/article";
  // Handle pages are measured together; never send a person's handle to GA.
  if (/^\/[a-z0-9_-]+$/iu.test(path)) return "/profile";
  return undefined;
}

function clearAnalyticsCookies(measurementId: string): void {
  for (const name of ["_ga", `_ga_${measurementId.slice(2)}`]) {
    for (const domain of ["", "; Domain=foundly.cc"]) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Secure${domain}`;
    }
  }
}

function loadGoogleTag(browser: AnalyticsWindow, id: string): void {
  const dataLayer = (browser.dataLayer ??= []);
  const gtag: GoogleTag = function () {
    dataLayer.push(arguments);
  };
  browser.gtag = gtag;
  gtag("consent", "default", grantedConsent);
  gtag("js", new Date());
  gtag("config", id, {
    ...safePageDefaults,
    page_location: `${productionOrigin}/`,
    cookie_domain: "none",
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  // Cloudflare worker ambient types conflict with the browser append overload.
  // oxlint-disable-next-line unicorn/prefer-dom-node-append
  document.head.appendChild(script);
}

export const updateGoogleAnalytics = (
  measurementId: string | undefined,
  choice: AnalyticsConsent | null,
  pathname: string,
): void => {
  if (
    typeof window === "undefined" ||
    window.location.origin !== productionOrigin ||
    measurementId === undefined ||
    !/^G-[A-Z0-9]+$/u.test(measurementId)
  )
    return;

  const browser: AnalyticsWindow = window;
  const disableKey = `ga-disable-${measurementId}` as const;
  if (choice !== "allow") {
    Reflect.set(browser, disableKey, true);
    if (activeTag) activeTag.lastPath = undefined;
    if (choice === "deny") clearAnalyticsCookies(measurementId);
    return;
  }

  const path =
    (pathname.split(/[?#]/u, 1)[0] ?? "").replace(/\/+$/u, "") || "/";
  const page = analyticsPath(path);
  if (page === undefined) {
    if (activeTag) {
      Reflect.set(browser, disableKey, true);
      activeTag.lastPath = undefined;
    }
    return;
  }
  if (activeTag && activeTag.id !== measurementId) return;

  Reflect.set(browser, disableKey, false);
  if (activeTag === undefined) {
    activeTag = { id: measurementId };
    loadGoogleTag(browser, measurementId);
  }

  if (activeTag.lastPath === path) return;
  activeTag.lastPath = path;
  browser.gtag?.("event", "page_view", {
    ...safePageDefaults,
    page_location: `${productionOrigin}${page}`,
    send_to: measurementId,
  });
};
