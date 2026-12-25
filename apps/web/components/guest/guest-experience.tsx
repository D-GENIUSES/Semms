"use client";

import { BookOpen, ClipboardList, type LucideIcon, Trophy, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode } from "react";
import { StudentFeed } from "@/components/home/student-feed";
import { ShellFrame } from "@/components/shell/shell-frame";
import { Button } from "@/components/ui/button";
import { CenterStage, FooterBar, Screen } from "@/components/ui/list";
import { GuestBattles } from "./guest-battles";

const accountViews = {
  social: { icon: UsersRound, title: "Find your classmates", description: "Sign in to find classmates and manage your friends." },
  profile: { icon: UserRound, title: "Your profile", description: "Sign in to open your profile." },
  mock: { icon: ClipboardList, title: "Mock exams", description: "Sign in to try timed assessments and track your results." },
};

export function GuestExperience() {
  const params = useSearchParams();
  const view = params.get("view");
  let pathname = "/home";
  let content: ReactNode;

  switch (view) {
    case "study":
      pathname = "/study";
      content = <AccountPrompt icon={BookOpen} title="Your courses live here" description="Sign in to access your courses and start studying." next={pathname} />;
      break;
    case "classrooms":
      pathname = "/classrooms";
      content = <AccountPrompt icon={UsersRound} title="Join your class" description="Sign in to join your classroom." next={pathname} />;
      break;
    case "battles":
      pathname = "/battles";
      content = <GuestBattles />;
      break;
    case "leaderboard":
      pathname = "/leaderboard";
      content = <GuestLeaderboard />;
      break;
    case "social":
    case "profile":
    case "mock": {
      pathname = view === "mock" ? "/home" : `/${view}`;
      content = <AccountPrompt {...accountViews[view]} next={pathname} />;
      break;
    }
    default:
      content = <StudentFeed />;
  }

  return <ShellFrame guest pathname={pathname} guestControls={<GuestControls next={pathname} />}>{content}</ShellFrame>;
}

function GuestLeaderboard() {
  return <AccountPrompt icon={Trophy} title="Climb the leaderboard" description="Students earn XP from lessons, quizzes and battles, and move up through the leagues. Create an account to take part." next="/leaderboard" />;
}

function AccountPrompt({ icon: Icon, title, description, next }: { icon: LucideIcon; title: string; description: string; next: string }) {
  const destination = encodeURIComponent(next);
  return <Screen narrow>
    <CenterStage>
      <span className="stage-icon"><Icon size={38} strokeWidth={1.8} aria-hidden /></span>
      <h1>{title}</h1>
      <p>{description}</p>
    </CenterStage>
    <FooterBar>
      <Button asChild variant="outline"><Link href={`/sign-in?next=${destination}`}>Sign in</Link></Button>
      <Button asChild><Link href={`/sign-up?next=${destination}`}>Create account</Link></Button>
    </FooterBar>
  </Screen>;
}

function GuestControls({ next }: { next: string }) {
  const destination = encodeURIComponent(next);
  return <Button asChild size="sm" variant="outline"><Link href={`/sign-in?next=${destination}`}>Sign in</Link></Button>;
}
