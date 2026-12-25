"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Award, Gauge, Pencil, School, Users } from "lucide-react";
import { useFriends, useProfile, useXpProgress } from "@semms/api/react";
import { formatNumber, NIGERIAN_UNIVERSITIES, xpProgress, type RegistrationAcademicInput } from "@semms/core";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Avatar } from "@/components/ui/avatar";
import { Group, IconLead, MiniProgress, Row, RowValue, Screen } from "@/components/ui/list";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { PROFILE_ACCOUNT, PROFILE_MORE, type ProfileSettingsSection } from "./profile-navigation";
import { ProfileBadges, ProfileOverview } from "./profile-panels";

const ProfileSettings = dynamic(() => import("./profile-settings").then(m => m.ProfileSettings));
const ProfileEditForm = dynamic(() => import("./profile-edit-form").then(m => m.ProfileEditForm));
const ProfileFriends = dynamic(() => import("./profile-friends").then(m => m.ProfileFriends));

const learningTitles = { overview: "Strengths and activity", badges: "Badges", friends: "Friends", edit: "Edit profile" } as const;
type LearningView = keyof typeof learningTitles;
type View = "profile" | LearningView | ProfileSettingsSection;

export function ProfileView({ registration = null, email = null }: { registration?: RegistrationAcademicInput | null; email?: string | null }) {
  const [view, setView] = useState<View>("profile");
  const opener = useRef("");
  const profile = useProfile();
  const friends = useFriends();
  const xp = useXpProgress();
  if (profile.isPending) return <LoadingState variant="profile" label="Loading your profile…" lines={3} />;
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />;

  const openView = (next: Exclude<View, "profile">) => {
    if (view === "profile") opener.current = `profile-open-${next}`;
    setView(next);
    window.scrollTo(0, 0);
  };
  const closeView = () => {
    setView("profile");
    requestAnimationFrame(() => document.getElementById(opener.current)?.querySelector("button")?.focus());
  };
  const p = profile.data;
  const progress = xpProgress(p.xp_total);
  const university = p.academic?.university.name ?? NIGERIAN_UNIVERSITIES.find(item => item.value === registration?.universitySlug)?.label;
  const academicLine = [p.academic?.department.name ?? registration?.department, p.academic?.level.label].filter(Boolean).join(", ");
  const accepted = friends.data?.people.filter(person => person.state === "accepted").length ?? 0;
  const requests = friends.data?.people.filter(person => person.state === "pending" && person.incoming).length ?? 0;
  const row = (id: Exclude<View, "profile">, title: string, lead: React.ReactNode, trail?: React.ReactNode) =>
    <div id={`profile-open-${id}`} key={id}><Row onClick={() => openView(id)} lead={lead} title={title} trail={trail} /></div>;

  if (view !== "profile") {
    const isLearning = view in learningTitles;
    return <Screen narrow>
      {isLearning ? <ScreenBar title={learningTitles[view as LearningView]} back={closeView} /> : null}
      {view === "overview" ? <ProfileOverview />
        : view === "badges" ? <ProfileBadges />
        : view === "friends" ? <ProfileFriends />
        : view === "edit" ? <ProfileEditForm key={p.id} profile={p} />
        : <ProfileSettings section={view as ProfileSettingsSection} profile={p} registration={registration} email={email} onEdit={() => openView("edit")} onClose={closeView} />}
    </Screen>;
  }

  return <Screen narrow>
    <Group>
      <div className="profile-head">
        <Link href={`/people/${p.id}`} aria-label="View your public profile"><Avatar name={p.display_name} path={p.avatar_path} size={72} eager /></Link>
        <div>
          <h2>{p.display_name}</h2>
          {p.username ? <p>@{p.username}</p> : null}
          {academicLine ? <p>{academicLine}</p> : null}
        </div>
      </div>
      <dl className="stat-strip">
        <div><dt>XP</dt><dd data-profile-xp>{formatNumber(p.xp_total)}</dd></div>
        <div><dt>day streak</dt><dd>{formatNumber(p.streak.current)}</dd></div>
        <div><dt>battles</dt><dd>{formatNumber(p.learning_totals.battles_completed)}</dd></div>
      </dl>
      <Row title={`Level ${progress.level}`} sub={`${formatNumber(progress.required - progress.earned)} XP to level ${progress.level + 1}`} trail={<MiniProgress value={progress.earned} max={progress.required} label={`Progress to level ${progress.level + 1}`} />} />
    </Group>
    <Group title="Learning">
      {row("overview", "Strengths and activity", <IconLead icon={Gauge} tone="teal" />)}
      {row("badges", "Badges", <IconLead icon={Award} tone="amber" />, xp.data ? <RowValue>{xp.data.badges.length} earned</RowValue> : undefined)}
      {row("friends", "Friends", <IconLead icon={Users} tone="pink" />, requests ? <span className="pill">{requests} new</span> : friends.data ? <RowValue>{accepted}</RowValue> : undefined)}
      <Row href="/classrooms" lead={<IconLead icon={School} tone="green" />} title="Classrooms" />
    </Group>
    <Group title="Account">
      {row("edit", "Edit profile", <IconLead icon={Pencil} tone="blue" />)}
      {PROFILE_ACCOUNT.map(item => row(item.id, item.label, <IconLead icon={item.icon} tone={item.tone} />, item.id === "academic" && university ? <RowValue>{p.academic?.level.label}</RowValue> : undefined))}
    </Group>
    <Group title="More">
      {PROFILE_MORE.map(item => row(item.id, item.label, <IconLead icon={item.icon} tone={item.tone} />))}
      <div className="row-action"><SignOutButton /></div>
    </Group>
  </Screen>;
}
