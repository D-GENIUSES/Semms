import { captureException, init } from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-options";

init(sentryOptions);

export { captureException };
