# Error monitoring (Sentry)

Off until `NEXT_PUBLIC_SENTRY_DSN` is set in the hosting settings and the site is rebuilt.

- `NEXT_PUBLIC_SENTRY_DSN`: public address that errors go to.
- `SENTRY_AUTH_TOKEN` (secret), `SENTRY_ORG`, `SENTRY_PROJECT`: optional, build only. They upload source maps, so
  reports show real file names. The maps are deleted from the site after the upload. A failed upload does not stop
  the build, so look for "Successfully uploaded source maps" in the hosting build log.
- Organisation `jdh-studio`, project `senns-web`, stored in Sentry's US region.

Only errors are sent: no session recording, page timing, visit counts or logs. `apps/web/lib/sentry-options.ts`
turns off the SDK's default collection of cookies, headers, form contents and user details, and `cleanEvent`
removes emails, sign-in tokens, phone numbers and everything after `?` or `#` in web addresses. Lost connections
are ignored. In the browser the SDK loads after the page is ready.

Covered: browser faults, error screens, and server errors that nothing caught. Not covered: errors that an API
route catches and answers itself, the Supabase functions, and the mobile app.
