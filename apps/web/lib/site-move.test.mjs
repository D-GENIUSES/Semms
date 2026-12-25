import assert from "node:assert/strict";
import test from "node:test";
import { oldAddressAction } from "./site-move.ts";
import { isSameOriginRequest } from "./supabase/request-auth.ts";

const PHONE = "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36";
const ask = (path, more = {}) => oldAddressAction({ host: "scholau.com", method: "GET", path, agent: PHONE, saveFirst: false, ...more });
function withSite(value, run) {
  const before = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = value;
  try { run(); } finally { if (before === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = before; }
}

test("nothing changes on either address until the site address setting says senns.app", () => {
  withSite("https://scholau.com", () => assert.equal(ask("/home"), "serve"));
  withSite("https://senns.app", () => {
    for (const host of ["senns.app", "localhost:3000", null]) assert.equal(ask("/home", { host }), "serve");
  });
});
test("the old address shows the moved page, but keeps email links, saving and app files working", () => {
  withSite("https://senns.app/", () => {
    for (const path of ["/", "/home", "/study/courses/1/notes", "/sign-in", "/authors"]) assert.equal(ask(path), "moved", path);
    assert.equal(ask("/home", { host: "WWW.scholau.com" }), "moved");
    for (const path of ["/auth/confirm", "/auth/callback", "/reset-password", "/api/material-ingestion/worker", "/offline"]) assert.equal(ask(path), "serve", path);
    assert.equal(ask("/home", { method: "POST" }), "serve");
    assert.equal(ask("/sign-in", { saveFirst: true }), "serve");
    assert.equal(ask("/lecturer/scan", { saveFirst: true }), "serve");
    for (const path of ["/home", "/lecturer"]) assert.equal(ask(path, { saveFirst: true }), "moved");
    for (const agent of ["Mozilla/5.0 (compatible; Googlebot/2.1)", "WhatsApp/2.23", "facebookexternalhit/1.1"]) assert.equal(ask("/courses", { agent }), "forward", agent);
  });
});
test("only the old address itself may still send its own forms", () => {
  const post = (origin, host) => isSameOriginRequest(new Request(`https://${host}/api/auth/google-signup-attempt`, { method: "POST", headers: { origin, host } }));
  withSite("https://senns.app", () => {
    assert.equal(post("https://senns.app", "senns.app"), true);
    assert.equal(post("https://scholau.com", "scholau.com"), true);
    assert.equal(post("https://scholau.com", "senns.app"), false);
    assert.equal(post("https://attacker.example", "scholau.com"), false);
  });
  withSite("https://example.com", () => assert.equal(post("https://scholau.com", "scholau.com"), false));
});
