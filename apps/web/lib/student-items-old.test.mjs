import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { mergeItems } from "./student-items-merge.ts";
import * as old from "./student-items-old.ts";

const compiled = ts.transpileModule(readFileSync(new URL("./student-items.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;

/** Behaves like sync_my_items_v1: the newest change wins, and the whole list comes back. */
function makeAccount() {
  const saved = new Map();
  const state = { saved, online: true, session: "ada", calls: 0, during: null };
  state.items = (kind, scope = "") => [...(saved.get(`${kind}:${scope}`)?.values() ?? [])];
  state.api = {
    supabase: { auth: { getSession: async () => ({ data: { session: { user: { id: state.session } } } }) } },
    syncMyItems: async (kind, scope, items) => {
      state.calls++;
      if (!state.online) throw new Error("offline");
      const list = saved.get(`${kind}:${scope}`) ?? new Map();
      saved.set(`${kind}:${scope}`, list);
      for (const item of structuredClone(items)) if (!(list.get(item.id)?.updated >= item.updated)) list.set(item.id, item);
      state.during?.();
      return { items: structuredClone([...list.values()]) };
    },
  };
  return state;
}
function makeDevice(entries) {
  const map = new Map(Object.entries(entries));
  return { map, get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
}
/** Opens the app as this person, as a fresh page load. */
async function openApp(account, device, owner = "ada") {
  const listeners = new Map();
  globalThis.localStorage = device;
  const window = { addEventListener: (name, run) => listeners.set(name, run), removeEventListener() {}, setTimeout() {}, clearTimeout() {} };
  const mocks = {
    react: { useEffect: (run) => run(), useMemo: (make) => make(), useSyncExternalStore: (_, get) => get() },
    "@semms/api/react": { useSemmsApi: () => account.api, useProfile: () => ({}) },
    "./student-items-merge": { mergeItems }, "./student-items-old": old,
  };
  const exports = {};
  new Function("require", "exports", "window", compiled)((id) => mocks[id], exports, window);
  exports.useMoveOldItems(owner);
  const settle = () => new Promise((done) => setTimeout(done, 20));
  await settle();
  return { app: exports, reconnect: async () => { listeners.get("online")(); await settle(); } };
}
const PLAN = { title: "Revise", date: "2027-01-10", kind: "Task" };
const oldDevice = () => makeDevice({
  "scholau:course-notes:c1": "first course", "scholau:course-notes:c2": "second course",
  "scholau:planner:ada": JSON.stringify([PLAN]), "scholau:planner:ben": JSON.stringify([{ ...PLAN, title: "Ben's" }]),
  "scholau.theme": "dark",
});
const left = (device) => [...device.map.keys()].filter((key) => key.startsWith("scholau")).sort();

test("every course's notes and the student's own planner move without opening those pages", async () => {
  const account = makeAccount(), device = oldDevice();
  await openApp(account, device);
  assert.equal(account.items("note", "c1")[0].data.body, "first course");
  assert.equal(account.items("note", "c2")[0].data.body, "second course");
  assert.deepEqual(account.items("planner").map((item) => item.data), [PLAN]);
  assert.deepEqual(left(device), ["scholau.theme", "scholau:planner:ben"]);
});
test("offline keeps the device copy, and it moves when the connection returns", async () => {
  const account = makeAccount(), device = oldDevice(), before = left(device);
  account.online = false;
  const app = await openApp(account, device);
  assert.deepEqual(left(device), before);
  account.online = true;
  await app.reconnect();
  assert.equal(account.items("note", "c1").length, 1);
  assert.deepEqual(left(device), ["scholau.theme", "scholau:planner:ben"]);
});
test("moving twice adds nothing and never replaces a newer edit or brings back a deleted item", async () => {
  const account = makeAccount();
  await openApp(account, oldDevice());
  const note = account.items("note", "c1")[0], task = account.items("planner")[0];
  Object.assign(note, { updated: 900, data: { ...note.data, body: "edited since" } });
  Object.assign(task, { updated: 900, deleted: true });
  await openApp(account, oldDevice());
  assert.deepEqual(account.items("note", "c1"), [note]);
  assert.deepEqual(account.items("planner"), [task]);
});
test("different notes for one course on two devices are both kept", async () => {
  const account = makeAccount();
  for (const body of ["from the phone", "from the laptop"]) await openApp(account, makeDevice({ "scholau:course-notes:c1": body }));
  assert.deepEqual(account.items("note", "c1").map((item) => item.data.body), ["from the phone", "from the laptop"]);
});
test("a note changed while it is being saved stays on the device", async () => {
  const account = makeAccount(), device = makeDevice({ "scholau:course-notes:c1": "before" });
  account.during = () => device.setItem("scholau:course-notes:c1", "after");
  await openApp(account, device);
  assert.equal(device.getItem("scholau:course-notes:c1"), "after");
});
test("nothing is sent when another account is signed in, or when there is nothing old", async () => {
  const account = makeAccount(), device = oldDevice(), before = left(device);
  account.session = "ben";
  await openApp(account, device);
  assert.deepEqual(left(device), before);
  account.session = "ada";
  await openApp(account, makeDevice({ "scholau.theme": "dark" }));
  assert.equal(account.calls, 0);
});
test("a very long note is split without losing any of it", async () => {
  const account = makeAccount(), body = `${"x".repeat(49_999)}😀${"y".repeat(60_000)}`;
  await openApp(account, makeDevice({ "scholau:course-notes:c1": body }));
  const parts = account.items("note", "c1");
  assert.equal(parts.length, 3);
  assert.equal(parts.map((item) => item.data.body).join(""), body);
  assert.ok(parts.every((item) => item.data.body.length <= 50_000 && item.data.body.isWellFormed()));
});
test("changes made offline in this version also move, and only leave the device when the account has them", async () => {
  const account = makeAccount(), device = makeDevice({ "senns:exam:ada:": JSON.stringify([{ id: "e1", data: { a: 1 }, updated: 5, dirty: true }]), "senns:exam:ben:": JSON.stringify([{ id: "e2", data: {}, updated: 5, dirty: true }]) });
  account.online = false;
  const { app } = await openApp(account, device);
  assert.equal(app.hasItemsToMove("ada"), true);
  account.online = true;
  await app.moveOldItems(account.api, "ada");
  assert.equal(app.hasItemsToMove("ada"), false);
  assert.equal(app.hasItemsToMove("ben"), true);
  assert.deepEqual(account.items("exam").map((item) => item.id), ["e1"]);
});
test("a signed-out device is asked to sign in only when it holds something worth saving", () => {
  const check = (entries) => { globalThis.localStorage = makeDevice(entries); return old.hasUnownedItems(); };
  assert.equal(check({ "scholau.theme": "dark", "scholau:course-notes:c1": "  ", "scholau:planner:ada": "[]", "senns:note:ada:c1": JSON.stringify([{ id: "a", updated: 1, data: {} }]) }), false);
  assert.equal(check({ "scholau:course-notes:c1": "words" }), true);
  assert.equal(check({ "scholau:planner:ada": JSON.stringify([PLAN]) }), true);
});
