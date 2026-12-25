"use client";

import { Bell, Shield } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Streak } from "@semms/api";
import { LegalLinks } from "@/components/legal-links";
import { ThemePicker } from "@/components/theme";
import { Logo, LogoMark } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isActive, studentNav } from "./nav-items";
import { NavbarPeopleSearch } from "./people-search";
import { BackButton, ScreenActionsSlot, ScreenBarProvider, useScreenBarState } from "./screen-bar";
import { StreakBadge } from "./streak-badge";

export function ShellFrame({ children, pathname = "/home", displayName = "", unread = 0, isAdmin = false, guest = false, avatarPath = null, streak, guestControls }: {
  children: ReactNode; pathname?: string; displayName?: string; unread?: number; isAdmin?: boolean; guest?: boolean; avatarPath?: string | null; streak?: Streak; guestControls?: ReactNode;
}) {
  const bar = useScreenBarState(pathname);
  const destination = (href: string) => guest ? href === "/home" ? "/home" : `/home?view=${href.slice(1)}` : href;
  const isHome = pathname === "/home";
  const findsPeople = /^\/(battles|social|profile)$/.test(pathname);
  const firstName = displayName.trim().split(/\s+/)[0];
  if (!guest && pathname === "/play/arrows") return <main id="main" tabIndex={-1} className="arrow-focus-main">{children}</main>;

  const nav = studentNav.map(({ href, label, icon }) => ({ href: destination(href), label, icon, active: isActive(pathname, href) }));
  return <div className={cn("student-shell", guest && "guest-shell")}>
    <aside className="desktop-sidebar">
      <Link href={destination("/home")} aria-label="Senns home" className="sidebar-logo"><Logo /></Link>
      <nav aria-label="Main" className="sidebar-nav">
        {nav.map(({ href, label, icon: Icon, active }) => <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("sidebar-link", active && "is-active")}><Icon size={20} /><span>{label}</span></Link>)}
        {isAdmin ? <Link href="/admin" className="sidebar-link"><Shield size={20} strokeWidth={1.8} aria-hidden /><span>Admin</span></Link> : null}
      </nav>
      <div className="sidebar-footer">{guest ? <div><strong>Exploring Senns</strong><Link href="/sign-up">Create account</Link></div> : <><Avatar name={displayName} path={avatarPath} size={40} /><div><strong>{displayName || "Your account"}</strong><Link href="/profile">View profile</Link></div></>}</div>
    </aside>
    <div className="shell-body">
      <header className={cn("app-header", isHome && "home-header")} data-tour={isHome ? "home" : undefined}>
        {guest
          ? bar.back
            ? <><BackButton href={bar.back} /><span className="screen-title">{bar.title}</span></>
            : <><Link href="/home" aria-label="Senns home" className="guest-header-brand"><Logo className="h-9" /></Link>{isHome ? null : <span className="screen-title max-md:hidden">{bar.title}</span>}</>
          : <>
            {bar.back ? <BackButton href={bar.back} /> : null}
            {isHome ? <LogoMark className="header-greeting-mark" /> : null}
            <h1 className="screen-title">{isHome ? firstName ? `Hey, ${firstName}` : "Hey" : bar.title}</h1>
          </>}
        <div className="header-account">
          {guest ? guestControls ?? <Button asChild size="sm" variant="outline"><Link href="/sign-in">Sign in</Link></Button> : <>
            <ScreenActionsSlot />
            {findsPeople ? <NavbarPeopleSearch /> : null}
            {isHome && streak ? <StreakBadge streak={streak} /> : null}
            {isHome ? <Link href="/notification-settings" className="notification-button" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
              <Bell size={23} strokeWidth={1.9} aria-hidden />
              {unread > 0 ? <span aria-hidden className="notification-badge">{unread > 9 ? "9+" : unread}</span> : null}
            </Link> : null}
            {isHome && isAdmin ? <Link href="/admin" className="notification-button md:hidden" aria-label="Admin"><Shield size={22} strokeWidth={1.9} aria-hidden /></Link> : null}
          </>}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="app-main">
        <ScreenBarProvider onChange={bar.setCustom}>{children}</ScreenBarProvider>
        {guest ? <footer className="guest-footer"><ThemePicker /><LegalLinks /></footer> : null}
      </main>
    </div>
    <nav aria-label="Main" className="mobile-navigation"><ul>{nav.map(({ href, label, icon: Icon, active }) => <li key={href}><Link href={href} aria-current={active ? "page" : undefined}><Icon /><span>{label}</span></Link></li>)}</ul></nav>
  </div>;
}
