"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createContext, type ReactNode, useContext, useLayoutEffect, useMemo, useState } from "react";
import { createSlot } from "./slot";

/** `back` is an address, or a function for sub-screens that live on the same page. */
type Back = string | (() => void) | null;
type Bar = { title?: string; back?: Back };
const BarContext = createContext<((bar: Bar | null) => void) | null>(null);
const actions = createSlot();

/** Titles for screens that do not name themselves. The longest match wins. */
const routes: [RegExp, string, ((path: string) => string) | null][] = [
  [/^\/study$/, "Study", null],
  [/^\/study\/mistakes/, "My mistakes", () => "/study"],
  [/^\/study\/assignments\/[^/]+/, "Assignment", () => "/study/assignments"],
  [/^\/study\/assignments/, "Assignments", () => "/study"],
  [/^\/study\/tests/, "Tests and quizzes", () => "/study"],
  [/^\/study\/cgpa/, "CGPA calculator", () => "/study"],
  [/^\/study\/past-questions/, "Past questions", () => "/study"],
  [/^\/study\/panic/, "48-hour panic mode", () => "/study"],
  [/^\/study\/shared-quizzes\/[^/]+/, "Shared quiz", () => "/study/shared-quizzes"],
  [/^\/study\/shared-quizzes/, "Shared quizzes", () => "/study"],
  [/^\/study\/lessons\//, "Lesson", () => "/study"],
  [/^\/study\/assessments\//, "Before you start", () => "/study"],
  [/^\/study\/courses\/[^/]+$/, "Course", () => "/study"],
  [/^\/study\/courses\/[^/]+\/past-questions\/[^/]+/, "Past paper", path => path.split("/").slice(0, 5).join("/")],
  [/^\/study\/courses\/[^/]+\/past-questions/, "Past questions", courseOf],
  [/^\/study\/courses\/[^/]+\/outline/, "Course outline", courseOf],
  [/^\/study\/courses\/[^/]+\/materials/, "Course material", courseOf],
  [/^\/study\/courses\/[^/]+\/videos/, "Videos", courseOf],
  [/^\/study\/courses\/[^/]+\/notes/, "Notes", courseOf],
  [/^\/study\/courses\/[^/]+\/flashcards/, "Flashcards", courseOf],
  [/^\/study\/courses\/[^/]+\/assignments/, "Assignments", courseOf],
  [/^\/study\/courses\/[^/]+\/assessments/, "Tests and quizzes", courseOf],
  [/^\/battles$/, "Play", null],
  [/^\/battles\/history/, "Battle history", () => "/battles"],
  [/^\/battles\/invite/, "Battle invite", () => "/battles"],
  [/^\/battles\//, "New battle", () => "/battles"],
  [/^\/play\//, "Games", () => "/battles"],
  [/^\/leaderboard/, "Leaderboard", () => "/battles"],
  [/^\/feed/, "Feed", () => "/home"],
  [/^\/notifications/, "Notifications", () => "/home"],
  [/^\/social/, "Friends", () => "/profile"],
  [/^\/people\/[^/]+/, "Profile", () => "/people"],
  [/^\/people/, "Find people", () => "/social"],
  [/^\/profile/, "Profile", null],
  [/^\/classrooms/, "Classrooms", () => "/study"],
];
function courseOf(path: string) { return path.split("/").slice(0, 4).join("/"); }

export function useScreenBarState(pathname: string) {
  const [custom, setCustom] = useState<Bar | null>(null);
  const found = routes.find(([pattern]) => pattern.test(pathname));
  const title = custom?.title ?? found?.[1] ?? "";
  const back = custom?.back !== undefined ? custom.back : found?.[2]?.(pathname) ?? null;
  return { title, back, setCustom };
}

export function ScreenBarProvider({ onChange, children }: { onChange: (bar: Bar | null) => void; children: ReactNode }) {
  return <BarContext.Provider value={onChange}>{children}</BarContext.Provider>;
}

/** Lets a page name its own header. Returns false when no shared header is on screen. */
export function useScreenBar(title?: string, back?: Back) {
  const set = useContext(BarContext);
  useLayoutEffect(() => {
    if (!set || (title === undefined && back === undefined)) return;
    set({ title, back });
    return () => set(null);
  }, [set, title, back]);
  return Boolean(set);
}

export function ScreenBar({ title, back }: { title?: string; back?: Back }) {
  useScreenBar(title, back);
  return null;
}

/** Puts buttons at the right end of the shared header. */
export function ScreenActions({ children }: { children: ReactNode }) {
  return <actions.Fill>{children}</actions.Fill>;
}

export function ScreenActionsSlot() {
  return <actions.Slot className="screen-bar-actions" />;
}

export function BackButton({ href, label = "Back" }: { href: string | (() => void); label?: string }) {
  if (typeof href === "function") return <button type="button" onClick={href} className="screen-back" aria-label={label}><ArrowLeft size={23} strokeWidth={1.9} aria-hidden /></button>;
  return <Link href={href} className="screen-back" aria-label={label}><ArrowLeft size={23} strokeWidth={1.9} aria-hidden /></Link>;
}

/** Header and body for pages that open on their own, without the bottom menu. */
export function StandaloneScreen({ title, back, actions: buttons, children, footer }: { title: string; back?: Back; actions?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const [custom, setCustom] = useState<Bar | null>(null);
  const value = useMemo(() => setCustom, []);
  const target = custom?.back !== undefined ? custom.back : back;
  return (
    <div className="standalone-screen">
      <header className="app-header">
        <div className="standalone-inner">
          {target ? <BackButton href={target} /> : null}
          <h1 className="screen-title">{custom?.title ?? title}</h1>
          <div className="header-account"><ScreenActionsSlot />{buttons}</div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="app-main"><ScreenBarProvider onChange={value}>{children}</ScreenBarProvider></main>
      {footer}
    </div>
  );
}
