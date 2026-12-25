import { SENTRY_DSN } from "@/lib/sentry-options";

let started: Promise<typeof import("@/lib/sentry-client")> | null = null;

/** Sentry is a separate download, fetched after the page is ready, so it never slows a page down. */
export function startErrorReports() {
  started ??= import("@/lib/sentry-client").catch((error) => { started = null; throw error; });
  return started;
}

/** Sends an error that a screen caught and handled. Does nothing until Sentry is set up. */
export function reportError(error: unknown) {
  if (!SENTRY_DSN) return;
  void startErrorReports().then((sentry) => sentry.captureException(error)).catch(() => undefined);
}
