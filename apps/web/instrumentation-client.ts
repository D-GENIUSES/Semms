import { reportError, startErrorReports } from "@/lib/report-error";
import { SENTRY_DSN } from "@/lib/sentry-options";

if (SENTRY_DSN) {
  // Until Sentry has loaded, catch faults here and pass them on. Afterwards it listens by itself.
  const onError = (event: ErrorEvent) => { if (event.error) reportError(event.error); };
  const onRejection = (event: PromiseRejectionEvent) => reportError(event.reason);
  addEventListener("error", onError);
  addEventListener("unhandledrejection", onRejection);
  const start = () => void startErrorReports().then(() => {
    removeEventListener("error", onError);
    removeEventListener("unhandledrejection", onRejection);
  }).catch(() => undefined);
  const whenIdle = () => { if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 5000 }); else setTimeout(start, 2000); };
  if (document.readyState === "complete") whenIdle();
  else addEventListener("load", whenIdle, { once: true });
}
