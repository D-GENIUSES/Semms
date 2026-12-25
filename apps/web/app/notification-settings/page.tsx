import { requireSession } from "@/lib/session";
import { StandaloneScreen } from "@/components/shell/screen-bar";
import { ServiceUnavailable } from "@/components/service-unavailable";
import { NotificationSettings } from "@/components/notifications/notification-settings";
import { NotificationsView } from "@/app/(student)/notifications/notifications-view";

export default async function NotificationSettingsPage() {
  const session = await requireSession("/notification-settings");
  if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;
  const home = session.profile.roles.includes("admin") ? "/admin" : session.profile.roles.includes("lecturer") || !session.profile.roles.includes("student") ? "/lecturer" : "/home";
  return <StandaloneScreen title="Notifications" back={home}>
    <NotificationsView settings={<NotificationSettings owner={session.userId} />} />
  </StandaloneScreen>;
}
