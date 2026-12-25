"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { SemmsApi, StudentItem, StudentItemKind } from "@semms/api";
import { useProfile, useSemmsApi } from "@semms/api/react";
import { type LocalItem, mergeItems } from "./student-items-merge";
import { findOldItems, oldNotes, oldPlanner, type OldItems } from "./student-items-old";

/**
 * Notes, tasks, CGPA courses and exam plans. Every change is kept on this device at once and then sent to the
 * student's account, so the same list opens on any phone or laptop and still works without a connection.
 */
type Status = "loading" | "saving" | "saved" | "device";
type Snapshot<D> = { items: LocalItem<D>[]; status: Status; ready: boolean };

const EMPTY: Snapshot<never> = { items: [], status: "loading", ready: false };

class ItemStore<D> {
  snapshot: Snapshot<D> = EMPTY;
  private listeners = new Set<() => void>();
  private timer: number | undefined;
  private running = false;
  private started = false;

  constructor(private api: SemmsApi, private kind: StudentItemKind, private scope: string, private key: string, private old?: OldItems<D>) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1) {
      window.addEventListener("online", this.sync);
      if (!this.started) this.load();
      void this.sync();
    }
    return () => {
      this.listeners.delete(listener);
      if (!this.listeners.size) window.removeEventListener("online", this.sync);
    };
  };

  /** Sends what is waiting on this device, without a page having to show it. */
  move = async () => {
    if (!this.started) this.load();
    await this.sync();
  };

  private load() {
    this.started = true;
    let items: LocalItem<D>[] = [];
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(this.key) ?? "[]");
      if (Array.isArray(saved)) items = saved.filter((item): item is LocalItem<D> => Boolean(item) && typeof item.id === "string" && typeof item.updated === "number" && Boolean(item.data));
    } catch { /* Nothing usable on this device. */ }
    try {
      // Items from the version that only saved on this device. They lose to anything newer in the account.
      const known = new Set(items.map((item) => item.id));
      const found = this.old?.read().filter((item) => !known.has(item.id)).map((item) => ({ ...item, updated: 1, dirty: true })) ?? [];
      items = [...items, ...found];
    } catch { /* Old items stay where they are. */ }
    this.set({ items, status: "loading", ready: items.length > 0 });
  }

  private set(next: Snapshot<D>) {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }

  private keep(items: LocalItem<D>[]) {
    try { localStorage.setItem(this.key, JSON.stringify(items)); return true; } catch { return false; }
  }

  change(items: { id: string; data: D; deleted?: boolean }[]) {
    const ids = new Set(items.map((item) => item.id));
    const updated = Date.now();
    const next = [...this.snapshot.items.filter((item) => !ids.has(item.id)), ...items.map((item) => ({ ...item, updated, dirty: true }))];
    this.keep(next);
    this.set({ items: next, status: "saving", ready: true });
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.sync(), 600);
  }

  sync = async () => {
    if (this.running) return;
    this.running = true;
    const sent = this.snapshot.items.filter((item) => item.dirty);
    let again = false;
    try {
      const { items } = await this.api.syncMyItems<D>(this.kind, this.scope, sent.map(({ id, data, updated, deleted }) => ({ id, data, updated, deleted: Boolean(deleted) })));
      const next = mergeItems(this.snapshot.items, sent, items);
      again = next.some((item) => item.dirty);
      this.keep(next);
      try { this.old?.clear(new Set(items.map((item) => item.id))); } catch { /* Old items stay where they are. */ }
      this.set({ items: next, status: again ? "saving" : "saved", ready: true });
    } catch {
      // Offline, or the account could not take it. The device copy stays and goes up next time.
      this.set({ ...this.snapshot, status: "device", ready: true });
    } finally { this.running = false; }
    if (again) void this.sync();
  };
}

const stores = new Map<string, ItemStore<unknown>>();
const noSubscription = () => () => {};

function storeFor<D>(api: SemmsApi, owner: string, kind: StudentItemKind, scope: string, old?: OldItems<D>) {
  const key = `senns:${kind}:${owner}:${scope}`;
  let store = stores.get(key) as ItemStore<D> | undefined;
  if (!store) {
    store = new ItemStore<D>(api, kind, scope, key, old);
    stores.set(key, store as ItemStore<unknown>);
  }
  return store;
}

/** Changes made in this version that have not reached the account yet, for example while offline. */
function unsent(owner: string) {
  return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "").flatMap((key) => {
    const [app, kind, person, ...scope] = key.split(":");
    if (app !== "senns" || person !== owner || !kind) return [];
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(saved) && saved.some((item) => item?.dirty) ? [{ kind: kind as StudentItemKind, scope: scope.join(":") }] : [];
    } catch { return []; }
  });
}

/** Whether this device still holds anything of this person's that their account does not have. */
export function hasItemsToMove(owner: string) {
  const { courses, planner } = findOldItems(owner);
  return planner || courses.length > 0 || unsent(owner).length > 0;
}

/** Sends everything `hasItemsToMove` finds. What the account does not confirm stays on the device. */
export async function moveOldItems(api: SemmsApi, owner: string, stopped = () => false) {
  try {
    const { courses, planner } = findOldItems(owner);
    const stores = [
      ...(planner ? [storeFor(api, owner, "planner", "", oldPlanner(owner))] : []),
      ...courses.map((course) => storeFor(api, owner, "note", course, oldNotes(course))),
      ...unsent(owner).map(({ kind, scope }) => storeFor(api, owner, kind, scope)),
    ];
    for (const store of new Set<ItemStore<never>>(stores as unknown as ItemStore<never>[])) {
      // Someone else may have signed in from another tab. Their account must not receive these.
      const { data } = await api.supabase.auth.getSession();
      if (stopped() || data.session?.user.id !== owner) return;
      await store.move();
    }
  } catch { /* The device copy stays and is tried again next time. */ }
}

/** Moves notes and planner entries that only this device has to the account, on whichever page the student opens first. */
export function useMoveOldItems(owner: string) {
  const api = useSemmsApi();
  useEffect(() => {
    let stopped = false;
    const move = () => void moveOldItems(api, owner, () => stopped);
    move();
    window.addEventListener("online", move);
    return () => { stopped = true; window.removeEventListener("online", move); };
  }, [api, owner]);
}

/** Pass `enabled: false` for visitors: asking for a profile without an account sends them to sign in. */
export function useStudentItems<D>(kind: StudentItemKind, scope = "", old?: OldItems<D>, enabled = true) {
  const api = useSemmsApi();
  const owner = useProfile(enabled).data?.id;
  // `old` is only read when the store is made, so a new object on each render is harmless.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const store = useMemo(() => owner ? storeFor<D>(api, owner, kind, scope, old) : null, [api, owner, kind, scope]);
  const snapshot = useSyncExternalStore<Snapshot<D>>(store?.subscribe ?? noSubscription, () => store?.snapshot ?? EMPTY, () => EMPTY);
  const items = useMemo(() => snapshot.items.filter((item) => !item.deleted), [snapshot.items]);
  return {
    items: items as StudentItem<D>[],
    ready: snapshot.ready,
    status: snapshot.status,
    save: (id: string, data: D) => store?.change([{ id, data }]),
    saveMany: (entries: { id: string; data: D }[]) => store?.change(entries),
    remove: (id: string) => {
      const found = store?.snapshot.items.find((item) => item.id === id);
      if (found) store?.change([{ id, data: found.data, deleted: true }]);
    },
  };
}

export const SAVE_STATUS: Record<Status, string> = {
  loading: "Loading…",
  saving: "Saving…",
  saved: "Saved to your account",
  device: "Saved on this device. It goes to your account when you are back online.",
};
