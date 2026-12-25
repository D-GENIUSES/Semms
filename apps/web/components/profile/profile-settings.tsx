"use client";

import dynamic from "next/dynamic";
import { Compass, FileText, KeyRound, Shield } from "lucide-react";
import type { Profile } from "@semms/api";
import type { RegistrationAcademicInput } from "@semms/core";
import { ReportDialog } from "@/components/report-dialog";
import { ScreenBar } from "@/components/shell/screen-bar";
import { ThemeSettings } from "@/components/theme";
import { Group, IconLead, Row, RowValue } from "@/components/ui/list";
import { AcademicDetailsCard } from "./academic-details-card";
import { AccountDeletionDialog } from "./account-deletion-dialog";
import { CourseRequests } from "./course-requests";
import { PROFILE_SETTINGS, type ProfileSettingsSection } from "./profile-navigation";

const NotificationSettings = dynamic(() => import("@/components/notifications/notification-settings").then(m => m.NotificationSettings));

export function ProfileSettings({ section, profile: p, registration, email, onClose, onEdit }: { section: ProfileSettingsSection; profile: Profile; registration: RegistrationAcademicInput | null; email: string | null; onClose: () => void; onEdit: () => void }) {
  const heading = PROFILE_SETTINGS.find(item => item.id === section)!.label;
  return <>
    <ScreenBar title={heading} back={onClose} />
    {section === "account" ? <>
      <Group title="Account" action={<button type="button" onClick={onEdit}>Edit</button>}>
        <Row title="Display name" trail={<RowValue>{p.display_name}</RowValue>} />
        <Row title="Username" trail={<RowValue>{p.username ? `@${p.username}` : p.display_name}</RowValue>} />
        <Row title="Email" trail={<RowValue>{email ?? "Not available"}</RowValue>} />
      </Group>
      <Group title="Privacy">
        <Row onClick={onEdit} title="Show me on leaderboards" sub={p.leaderboard_visible ? "Your profile appears on leaderboards." : "Your profile is hidden from leaderboards."} trail={<RowValue strong>{p.leaderboard_visible ? "On" : "Off"}</RowValue>} />
        <Row href={`/people/${p.id}`} title="View your public profile" />
      </Group>
    </> : null}
    {section === "academic" ? <AcademicDetailsCard academic={p.academic} registration={registration} /> : null}
    {section === "appearance" ? <ThemeSettings /> : null}
    {section === "courses" ? <CourseRequests /> : null}
    {section === "notifications" ? <NotificationSettings owner={p.id} /> : null}
    {section === "security" ? <>
      <Group><Row href="/change-password" lead={<IconLead icon={KeyRound} />} title="Change password" /></Group>
      <Group title="Delete account" note="We ask our support team to remove your profile, XP and history."><div className="group-body"><AccountDeletionDialog /></div></Group>
    </> : null}
    {section === "support" ? <Group>
      <Row href="/home?tour=1" lead={<IconLead icon={Compass} tone="blue" />} title="Show me around" sub="Take the quick tour again" />
      {p.roles.includes("admin") ? <Row href="/admin" lead={<IconLead icon={Shield} />} title="Admin" /> : null}
      <div className="group-body border-t border-line pt-5"><p>Something not working, or need a correction?</p><div><ReportDialog targetType="technical" triggerLabel="Contact support" title="Contact support" /></div></div>
    </Group> : null}
    {section === "legal" ? <Group>
      <Row href="/terms" lead={<IconLead icon={FileText} />} title="Terms of use" />
      <Row href="/privacy" lead={<IconLead icon={FileText} />} title="Privacy policy" />
    </Group> : null}
  </>;
}
