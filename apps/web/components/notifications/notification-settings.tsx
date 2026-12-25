"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useNotificationSettings } from "@semms/api/react";
import { Bell, BellOff, Play, Volume2 } from "lucide-react";
import { Group, IconLead, Row } from "@/components/ui/list";
import { Switch } from "@/components/ui/switch";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { currentPushSubscription, disableBrowserPush, enableBrowserPush, readPushDevice } from "@/lib/push-browser";
import { playNotificationChime } from "@/lib/notification-sound";

function subscribeSound(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("semms-sound", callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener("semms-sound", callback); };
}
function soundEnabled() {
  try { return localStorage.getItem("scholau.notification-sound") !== "off"; } catch { return true; }
}
export function NotificationSettings({ owner }: { owner: string }) {
  const settings = useNotificationSettings();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const sound = useSyncExternalStore(subscribeSound, soundEnabled, () => true);
  const [active, setActive] = useState(false);
  useEffect(() => {
    // Local state alone is insufficient after browser permission is revoked.
    let cancelled = false;
    async function check() {
      const device = readPushDevice();
      const subscription = await currentPushSubscription();
      const allowed = "Notification" in window && Notification.permission === "granted";
      if (!cancelled) setActive(Boolean(device?.owner === owner && subscription && allowed));
    }
    void check().catch(() => undefined);
    return () => { cancelled = true; };
  }, [owner]);
  if (settings.isPending) return <LoadingState variant="settings" label="Loading notifications…" />;
  if (settings.isError) return <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />;
  const savedDevice = readPushDevice();
  const serverActive = settings.data.devices.some((device) => device.device_key === savedDevice?.key && device.active);
  const enabled = active && serverActive;
  async function change(enable: boolean) {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      if (enable) await enableBrowserPush(settings.data!.vapid_public_key, owner);
      else await disableBrowserPush();
      setActive(enable);
      await settings.refetch();
      setMessage(enable ? "All notifications are enabled on this device." : "Notifications are off on this device.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update notifications. Please try again.");
    } finally { setBusy(false); }
  }
  return <Group title="This device">
    <div className="row" aria-busy={busy}>
      <IconLead icon={enabled ? Bell : BellOff} tone={enabled ? "blue" : "grey"} />
      <span className="row-copy"><span className="row-title">Push notifications</span><span id="device-description" className="row-sub">{busy ? "Updating…" : "Course updates. Quiet from 10 p.m. to 8 a.m."}</span></span>
      <Switch label="Notifications on this device" checked={enabled} describedBy="device-description" disabled={busy || (!enabled && !settings.data.push_available)} onChange={next => void change(next)} />
    </div>
    <div className="row">
      <IconLead icon={Volume2} tone={sound ? "blue" : "grey"} />
      <span className="row-copy"><span className="row-title">Sounds in the app</span><span id="sound-description" className="row-sub">Notifications, lessons and battles</span></span>
      <Switch label="Sounds in the app" checked={sound} describedBy="sound-description" onChange={next => {
        try { localStorage.setItem("scholau.notification-sound", next ? "on" : "off"); window.dispatchEvent(new Event("semms-sound")); }
        catch { setMessage("Your browser could not save sound preferences. Check site storage permissions."); }
      }} />
    </div>
    <Row onClick={() => {
      if (!sound) { setMessage("Turn sounds on to hear the preview."); return; }
      playNotificationChime();
    }} lead={<IconLead icon={Play} />} title="Hear the sound" trail={null} />
    {message ? <p role="status" aria-live="polite" className="group-note">{message}</p> : null}
    {!settings.data.push_available ? <p className="group-note">Push notifications are not available right now. Your inbox still works.</p>
      : !enabled ? <p className="group-note">If nothing happens, allow notifications for Senns in your browser settings, then switch them on here.</p> : null}
  </Group>;
}
