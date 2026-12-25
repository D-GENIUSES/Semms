/** OneSignal delivery. Used only when NEXT_PUBLIC_ONESIGNAL_APP_ID is set; otherwise Senns keeps its own Web Push. */
export const ONESIGNAL_APP_ID = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID ?? "";
/** Its own scope, so it never replaces /push-sw.js, which handles opening the app offline. */
export const ONESIGNAL_SCOPE = "/push/onesignal/";

type OneSignalSdk = {
  init(options: Record<string, unknown>): Promise<void>;
  Notifications: { requestPermission(): Promise<boolean> };
  User: { PushSubscription: { readonly id?: string | null; readonly token?: string | null; optIn(): Promise<void> } };
};
type OneSignalWindow = Window & { OneSignalDeferred?: Array<(sdk: OneSignalSdk) => void> };

const TIMEOUT_MS = 20_000;
const UNAVAILABLE = "Notifications could not be connected. Check your internet connection and try again.";
let loading: Promise<OneSignalSdk> | null = null;

function withTimeout<T>(work: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(UNAVAILABLE)), TIMEOUT_MS);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function loadSdk(): Promise<OneSignalSdk> {
  loading ??= withTimeout(new Promise<OneSignalSdk>((resolve, reject) => {
    ((window as OneSignalWindow).OneSignalDeferred ??= []).push((sdk) => {
      sdk.init({
        appId: ONESIGNAL_APP_ID,
        serviceWorkerPath: `${ONESIGNAL_SCOPE.slice(1)}OneSignalSDKWorker.js`,
        serviceWorkerParam: { scope: ONESIGNAL_SCOPE },
        notificationClickHandlerMatch: "origin",
        notificationClickHandlerAction: "navigate",
        // Senns asks for permission itself and decides which account owns the device.
        autoResubscribe: false,
        welcomeNotification: { disable: true },
        allowLocalhostAsSecureOrigin: location.hostname === "localhost" || location.hostname === "127.0.0.1",
      }).then(() => resolve(sdk), reject);
    });
    const script = document.createElement("script");
    script.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    script.defer = true;
    script.onerror = () => { script.remove(); reject(new Error(UNAVAILABLE)); };
    document.head.appendChild(script);
  })).catch((error) => { loading = null; throw error; });
  return loading;
}

/**
 * Connects this browser and returns its OneSignal ID. Call it after the browser permission is granted.
 * No account ID, name or email is given to OneSignal: Senns keeps the link between student and device.
 */
export async function subscribeOneSignal(): Promise<string> {
  const sdk = await loadSdk();
  return withTimeout((async () => {
    // With permission already granted this creates the subscription without showing a prompt.
    await sdk.Notifications.requestPermission();
    await sdk.User.PushSubscription.optIn();
    // The ID arrives once OneSignal's server has saved the device.
    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
      const { id, token } = sdk.User.PushSubscription;
      if (id && token) return id.toLowerCase();
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error(UNAVAILABLE);
  })());
}
