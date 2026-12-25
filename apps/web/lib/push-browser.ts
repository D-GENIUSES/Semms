"use client";

import { parseRpcError } from "@semms/api";
import { ONESIGNAL_APP_ID, ONESIGNAL_SCOPE, subscribeOneSignal } from "@/lib/onesignal";
import { getBrowserSupabase } from "@/lib/supabase/browser";

const PUSH_DEVICE_CACHE = "scholau-push-device";
const PUSH_DEVICE_PATH = "/__scholau/push-device";

type PushProvider = "webpush" | "onesignal";
const PROVIDER: PushProvider = ONESIGNAL_APP_ID ? "onesignal" : "webpush";
type PushDevice = { key: string; owner: string; vapidPublicKey?: string; provider?: PushProvider };

export type PushDeviceState = { key: string; owner: string; enabled: boolean; vapidPublicKey?: string };

export function pushSupportMessage(): string | null {
  if (!window.isSecureContext) return "Notifications need a secure HTTPS connection.";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios && !window.matchMedia("(display-mode: standalone)").matches && !(navigator as Navigator & { standalone?: boolean }).standalone) return "On iPhone or iPad, use Share → Add to Home Screen, open Senns from that icon, then enable notifications.";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "This browser does not support push notifications. Your inbox is still available.";
  if (Notification.permission === "denied") return "Open this site’s browser settings, change Notifications from Block to Allow, then return and tap Enable notifications.";
  return null;
}

function applicationServerKey(publicKey: string) {
  const normalized = publicKey.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normalized), (character) => character.charCodeAt(0));
}

async function subscribePush(registration: ServiceWorkerRegistration, publicKey: string) {
  try {
    return await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationServerKey(publicKey) });
  } catch {
    const old = await registration.pushManager.getSubscription();
    if (old) await old.unsubscribe();
    return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationServerKey(publicKey) });
  }
}

/** The worker at exactly this scope. The browser would otherwise answer with the one at "/". */
async function registrationFor(provider: PushProvider) {
  const path = provider === "onesignal" ? ONESIGNAL_SCOPE : "/";
  const registration = await navigator.serviceWorker.getRegistration(path);
  return registration && new URL(registration.scope).pathname === path ? registration : undefined;
}

/** The browser's own record of the subscription that is in use, if there is one. */
export async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator)) return null;
  return await (await registrationFor(PROVIDER))?.pushManager?.getSubscription() ?? null;
}

async function removeSubscription(provider: PushProvider) {
  const registration = await registrationFor(provider);
  await (await registration?.pushManager?.getSubscription())?.unsubscribe();
  for (const notification of await registration?.getNotifications() ?? []) notification.close();
}

export async function setLocalPushDevice(value: PushDeviceState) {
  try {
    const cache = await caches.open(PUSH_DEVICE_CACHE);
    await cache.put(new URL(PUSH_DEVICE_PATH, location.origin).href, new Response(JSON.stringify(value), {
      headers: { "Content-Type": "application/json" },
    }));
  } catch { /* Cache Storage is best-effort; IndexedDB still covers same-origin workers. */ }
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("scholau-push", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("settings");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction("settings", "readwrite");
        transaction.objectStore("settings").put(value, "device");
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally { db.close(); }
  } catch { /* Closed-app delivery can use Cache Storage alone if IndexedDB is blocked. */ }
}

export async function disableBrowserPush(revoke = true) {
  if (revoke) localStorage.removeItem("scholau.push.signup.v1");
  const saved = localStorage.getItem("scholau.push.device.v1");
  const device: { key: string; owner: string } | null = saved ? JSON.parse(saved) : null;
  if (device) await setLocalPushDevice({ ...device, enabled: false });
  let revokeError: Error | null = null;
  if (device && revoke) {
    const { error } = await getBrowserSupabase().rpc("revoke_push_token_v1", { p_platform: "web", p_device_key: device.key });
    if (error) revokeError = new Error("This device is disabled locally. Reconnect and disable again to finish server revocation.");
  }
  if ("serviceWorker" in navigator) {
    await removeSubscription("webpush");
    await removeSubscription("onesignal");
  }
  if (revokeError) throw revokeError;
  localStorage.removeItem("scholau.push.device.v1");
  localStorage.removeItem("scholau.push.endpoint.v1");
}

export async function enableBrowserPush(publicKey: string, owner: string) {
  const reason = pushSupportMessage();
  if (reason) {
    if ("Notification" in window && Notification.permission === "denied") postponePushPermission(owner);
    throw new Error(reason);
  }
  if (PROVIDER === "webpush" && !publicKey) throw new Error("Notification delivery is being configured. Please try again later.");
  // Keep the permission request directly attached to the user's click (required on Safari).
  if (Notification.permission !== "granted" && await Notification.requestPermission() !== "granted") {
    postponePushPermission(owner);
    throw new Error("Notifications were not enabled. You can keep using your inbox.");
  }
  const existing = readPushDevice();
  const device: PushDevice = { key: existing?.owner === owner ? existing.key : crypto.randomUUID(), owner, provider: PROVIDER };
  if (PROVIDER === "onesignal") {
    try {
      const subscriptionId = await subscribeOneSignal();
      await registerDevice(device, { provider: "onesignal", subscription_id: subscriptionId }, "onesignal");
      const subscription = await currentPushSubscription();
      saveDevice(device, subscription?.endpoint ?? "");
      // The old direct subscription is replaced on the server; stop the old worker showing anything too.
      await setLocalPushDevice({ key: device.key, owner, enabled: false });
      await removeSubscription("webpush").catch(() => undefined);
    } catch (error) { await removeSubscription("onesignal").catch(() => undefined); throw error; }
    return;
  }
  const registration = await navigator.serviceWorker.register("/push-sw.js", { scope: "/", updateViaCache: "none" });
  await navigator.serviceWorker.ready;
  const subscription = await subscribePush(registration, publicKey);
  try {
    await registerDevice(device, subscription.toJSON(), new URL(subscription.endpoint).hostname);
    device.vapidPublicKey = publicKey;
    saveDevice(device, subscription.endpoint);
    await setLocalPushDevice({ key: device.key, owner, enabled: true, vapidPublicKey: publicKey });
    await removeSubscription("onesignal").catch(() => undefined);
  } catch (error) { await subscription.unsubscribe(); throw error; }
}

async function registerDevice(device: PushDevice, config: object, provider: string) {
  const { error } = await getBrowserSupabase().rpc("enable_all_notifications_v1", {
    p_owner_id: device.owner, p_device_key: device.key, p_delivery_config: config,
    p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Lagos",
  });
  if (error) {
    // Provider name only: never log an endpoint, subscription ID or encryption keys.
    console.warn("Senns push registration rejected", JSON.stringify({ code: error.code, reason: error.hint || error.message, provider }));
    throw parseRpcError(error);
  }
  const { data } = await getBrowserSupabase().auth.getSession();
  if (data.session?.user.id !== device.owner) throw new Error("Sign in again to enable notifications.");
}

function saveDevice(device: PushDevice, endpoint: string) {
  localStorage.setItem("scholau.push.device.v1", JSON.stringify(device));
  localStorage.setItem("scholau.push.endpoint.v1", endpoint);
  localStorage.removeItem("scholau.push.signup.v1");
  localStorage.removeItem(`scholau.push.permission.v1:${device.owner}`);
  window.dispatchEvent(new Event("scholau-push-consent"));
}


export function readPushDevice(): PushDevice | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = JSON.parse(localStorage.getItem("scholau.push.device.v1") || "null");
    if (typeof saved?.key !== "string" || typeof saved?.owner !== "string") return null;
    return {
      key: saved.key, owner: saved.owner, provider: saved.provider === "onesignal" ? "onesignal" : "webpush",
      ...(typeof saved.vapidPublicKey === "string" ? { vapidPublicKey: saved.vapidPublicKey } : {}),
    };
  } catch { return null; }
}

export async function requestSignupNotifications(owner: string): Promise<boolean> {
  if (pushSupportMessage()) {
    if ("Notification" in window && Notification.permission === "denied") postponePushPermission(owner);
    return false;
  }
  // No awaits/network calls before the native prompt: this runs from Continue.
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") { postponePushPermission(owner); return false; }
  localStorage.removeItem(`scholau.push.permission.v1:${owner}`);
  localStorage.setItem("scholau.push.signup.v1", JSON.stringify({ owner, requestedAt: Date.now() }));
  return true;
}

const repairs = new Map<string, Promise<void>>();
/** Keep an already-allowed device subscribed so alerts continue after the app is closed. */
export function maintainBrowserPush(owner: string): Promise<void> {
  if (repairs.has(owner)) return repairs.get(owner)!;
  const attempt = async () => {
    if (pushSupportMessage() || !("Notification" in window) || Notification.permission !== "granted") return;
    const device = readPushDevice();
    if (!device || device.owner !== owner) return;
    const client = getBrowserSupabase();
    const { data: sessionData } = await client.auth.getSession();
    if (sessionData.session?.user.id !== owner) return;
    if (PROVIDER === "webpush" && !await registrationFor("webpush")) await navigator.serviceWorker.register("/push-sw.js", { scope: "/", updateViaCache: "none" });
    const subscription = await currentPushSubscription();
    if (device.provider === PROVIDER && subscription && localStorage.getItem("scholau.push.endpoint.v1") === subscription.endpoint) {
      if (PROVIDER === "webpush") await setLocalPushDevice({ key: device.key, owner: device.owner, enabled: true, vapidPublicKey: device.vapidPublicKey });
      return;
    }
    const { data, error } = await client.rpc("get_notification_preferences_v1");
    if (error || !data?.push_available || (PROVIDER === "webpush" && !data.vapid_public_key)) return;
    await enableBrowserPush(data.vapid_public_key, owner);
  };
  const promise = attempt().finally(() => repairs.delete(owner));
  repairs.set(owner, promise);
  return promise;
}

const enrollments = new Map<string, Promise<void>>();
export function enrollPendingNotifications(owner: string): Promise<void> {
  if (enrollments.has(owner)) return enrollments.get(owner)!;
  const attempt = async () => {
    let pending: { owner?: string; requestedAt?: number } | null;
    try { pending = JSON.parse(localStorage.getItem("scholau.push.signup.v1") || "null"); }
    catch { localStorage.removeItem("scholau.push.signup.v1"); return; }
    if (!pending || pending.owner !== owner) return;
    if (typeof pending.requestedAt !== "number" || Date.now() - pending.requestedAt > 7 * 86400000) {
      localStorage.removeItem("scholau.push.signup.v1"); return;
    }
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const client = getBrowserSupabase();
    const { data: sessionData } = await client.auth.getSession();
    if (sessionData.session?.user.id !== owner) return;
    const { data, error } = await client.rpc("get_notification_preferences_v1");
    if (error || !data?.push_available || (PROVIDER === "webpush" && !data.vapid_public_key)) throw new Error("Notifications are temporarily unavailable.");
    await enableBrowserPush(data.vapid_public_key, owner);
  };
  const promise = attempt().finally(() => enrollments.delete(owner));
  enrollments.set(owner, promise);
  return promise;
}

const PERMISSION_REMINDER_INTERVAL = 86400000;
export function readPushPermissionReminder(owner: string): { nextAskAt: number } | null {
  try {
    const value = JSON.parse(localStorage.getItem(`scholau.push.permission.v1:${owner}`) || "null");
    return typeof value?.nextAskAt === "number" && Number.isFinite(value.nextAskAt) ? value : null;
  } catch { return null; }
}
export function postponePushPermission(owner: string) {
  localStorage.setItem(`scholau.push.permission.v1:${owner}`, JSON.stringify({ nextAskAt: Date.now() + PERMISSION_REMINDER_INTERVAL }));
}
