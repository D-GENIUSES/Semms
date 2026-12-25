import type { BrowserOptions, ErrorEvent } from "@sentry/nextjs";

/** Public address that errors are sent to. Empty means Sentry is off and nothing leaves the app. */
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN ?? "";

const EMAIL = /[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)+/gi;
const TOKEN = /\beyJ[\w-]+\.[\w-]+\.[\w-]*|\b(?:Bearer|Key)\s+[\w.~+/=-]{8,}/g;
const QUERY = /(\bhttps?:\/\/[^\s?#"'<>]+)[?#][^\s"'<>]*/gi;
const PHONE = /(?<![\w-])\+?\d[\d ]{9,14}\d(?![\w-])/g;

/** Removes emails, sign-in tokens, phone numbers and everything after ? or # in web addresses. */
export function cleanText(text: string): string {
  return text.replace(QUERY, "$1").replace(TOKEN, "[token]").replace(EMAIL, "[email]").replace(PHONE, "[number]");
}
const cleanUrl = (url: string) => cleanText(url.split(/[?#]/)[0]!);

/** Last check before an error leaves the app: keep what helps fix it, drop what identifies the student. */
export function cleanEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.extra;
  delete event.server_name;
  if (event.message) event.message = cleanText(event.message);
  if (event.logentry) event.logentry = { message: cleanText(event.logentry.message ?? "") };
  if (event.request) {
    event.request = {
      ...(event.request.method ? { method: event.request.method } : {}),
      ...(event.request.url ? { url: cleanUrl(event.request.url) } : {}),
    };
  }
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = cleanText(exception.value);
    for (const frame of exception.stacktrace?.frames ?? []) delete frame.vars;
  }
  event.breadcrumbs = event.breadcrumbs?.flatMap((crumb) => {
    // Console lines and typed or clicked elements can hold names and answers; page moves and requests cannot.
    if (!["navigation", "fetch", "xhr", "http"].includes(crumb.category ?? "")) return [];
    const { url, from, to, method, status_code } = crumb.data ?? {};
    return [{
      type: crumb.type, category: crumb.category, level: crumb.level, timestamp: crumb.timestamp,
      data: {
        ...(typeof url === "string" ? { url: cleanUrl(url) } : {}),
        ...(typeof from === "string" ? { from: cleanUrl(from) } : {}),
        ...(typeof to === "string" ? { to: cleanUrl(to) } : {}),
        ...(method ? { method } : {}), ...(status_code ? { status_code } : {}),
      },
    }];
  });
  return event;
}

/** The SDK collects all of this unless told not to. */
const dataCollection: BrowserOptions["dataCollection"] = {
  userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false,
  graphQL: { document: false, variables: false }, genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false }, databaseQueryData: false, queues: false, stackFrameVariables: false,
};

/** Errors only: no session recording, no page timing, no logs. */
export const sentryOptions = {
  dsn: SENTRY_DSN,
  enabled: Boolean(SENTRY_DSN),
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.VERCEL_ENV ?? process.env.NODE_ENV,
  dataCollection,
  maxBreadcrumbs: 30,
  // A lost connection is not a fault in Senns and would use up the monthly allowance.
  ignoreErrors: [/^(TypeError: )?(Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.?|network error)( \(.*\))?$/i, /^AbortError/, /ResizeObserver loop/],
  denyUrls: [/^(chrome|moz|safari-web|safari)-extension:/i],
  // Skips the visit count the SDK would otherwise send on every page load.
  integrations: <T extends { name: string }>(defaults: T[]) => defaults.filter(({ name }) => name !== "BrowserSession" && name !== "ProcessSession"),
  beforeSend: cleanEvent,
};
