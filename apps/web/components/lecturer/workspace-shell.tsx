"use client";

import { BookOpen, Camera, ChevronDown, FileText, Megaphone, Menu, PanelsTopLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Logo } from "@/components/logo";
import { ThemePicker } from "@/components/theme";
import { BackButton, ScreenActionsSlot, ScreenBarProvider } from "@/components/shell/screen-bar";
import { Avatar } from "@/components/ui/avatar";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const workspaceLinks = [
  { href: "/lecturer", label: "My courses", icon: BookOpen },
  { href: "/lecturer/classrooms", label: "Classrooms", icon: PanelsTopLeft },
  { href: "/lecturer/materials", label: "Materials", icon: FileText },
  { href: "/lecturer/scan", label: "Scan", icon: Camera },
  { href: "/lecturer/announcements", label: "Announcements", icon: Megaphone },
];
const application = { href: "/lecturer/application", label: "Application status", icon: FileText };

const accountLinks = [
  { href: "/account/photo", label: "Profile photo" },
  { href: "/notification-settings", label: "Notifications" },
  { href: "/change-password", label: "Change password" },
];

const navLink = "sidebar-link";

function WorkspaceNavigation({ canTeach, mobile = false }: { canTeach: boolean; mobile?: boolean }) {
  const path = usePathname();
  const links = canTeach ? workspaceLinks : [application];
  return (
    <nav aria-label="Lecturer navigation" className="sidebar-nav">
      {links.map(({ href, label, icon: Icon }) => {
        const current = path === href || (href === "/lecturer" && path.startsWith("/lecturer/courses/")) || (href === "/lecturer/classrooms" && path.startsWith("/lecturer/classrooms/"));
        const link = (
          <Link href={href} aria-current={current ? "page" : undefined} className={cn(navLink, current && "is-active")}>
            <Icon size={21} strokeWidth={1.8} aria-hidden /> {label}
          </Link>
        );
        return mobile ? <DialogClose asChild key={href}>{link}</DialogClose> : <div key={href}>{link}</div>;
      })}
    </nav>
  );
}

function AccountMenu({ name, avatar, mobile = false }: { name: string; avatar?: string | null; mobile?: boolean }) {
  const safeName = name?.trim() || "Lecturer";
  const initials = safeName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" aria-label="Account menu" className={cn(navLink, mobile ? "justify-center" : "w-full")}>
          {avatar ? <Avatar name={safeName} path={avatar} size={32} /> : (
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-tint text-xs font-bold text-brand-primary">{initials || "SA"}</span>
          )}
          {!mobile ? <><span className="min-w-0 flex-1 truncate text-left text-sm">{safeName}</span><ChevronDown className="size-3.5 shrink-0 text-ink-muted" aria-hidden /></> : null}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-xs">
        <DialogTitle>Account</DialogTitle>
        <DialogDescription className="break-words">{safeName}</DialogDescription>
        <div className="space-y-0.5">
          {accountLinks.map(({ href, label }) => (
            <DialogClose key={href} asChild><Link href={href} className={navLink}>{label}</Link></DialogClose>
          ))}
          <div className="mt-2 border-t border-line px-3 pt-3">
            <p className="mb-2 text-sm font-semibold">Appearance</p>
            <ThemePicker />
          </div>
          <div className="mt-3 border-t border-line pt-2">
            <SignOutButton className="min-h-10 w-full justify-start" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function LecturerWorkspaceShell({
  children, name, avatar, canTeach,
}: {
  children: ReactNode;
  name: string;
  avatar?: string | null;
  canTeach: boolean;
}) {
  const home = canTeach ? "/lecturer" : "/lecturer/application";
  const [bar, setBar] = useState<{ title?: string; back?: string | (() => void) | null } | null>(null);
  return (
    <div className="lecturer-shell workspace">
      <aside className="workspace-sidebar">
        <Link href={home} aria-label="Senns lecturer home" className="sidebar-logo"><Logo className="h-9" /></Link>
        <p className="workspace-role">Lecturer</p>
        <WorkspaceNavigation canTeach={canTeach} />
        <div className="mt-auto border-t border-line pt-2"><AccountMenu name={name} avatar={avatar} /></div>
      </aside>
      <header className="workspace-top">
        <Dialog>
          <DialogTrigger asChild>
            <button type="button" aria-label="Open lecturer navigation" className="screen-back"><Menu size={23} strokeWidth={1.9} aria-hidden /></button>
          </DialogTrigger>
          <DialogContent className="max-w-xs">
            <DialogTitle>Lecturer</DialogTitle>
            <DialogDescription className="sr-only">Choose a section of your workspace.</DialogDescription>
            <WorkspaceNavigation canTeach={canTeach} mobile />
          </DialogContent>
        </Dialog>
        <Link href={home} aria-label="Senns lecturer home"><Logo className="h-8" /></Link>
        <AccountMenu name={name} avatar={avatar} mobile />
      </header>
      <main id="main" tabIndex={-1} className="lecturer-main workspace-main">
        {/* Pages shared with students name themselves; here that name becomes the page heading. */}
        <div className="workspace-heading" data-empty={!bar?.title || undefined}>
          {bar?.back ? <BackButton href={bar.back} /> : null}
          {bar?.title ? <h1>{bar.title}</h1> : null}
          <ScreenActionsSlot />
        </div>
        <ScreenBarProvider onChange={setBar}>{children}</ScreenBarProvider>
      </main>
    </div>
  );
}
