"use client";

import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BookOpen,
  ClipboardCheck,
  FileUp,
  Flag,
  ListChecks,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessagesSquare,
  ChevronRight,
  Megaphone,
  ScrollText,
  Swords,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useState,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import "./admin.css";
import { AccountPhotoLink } from "@/components/profile/account-photo-link";
import { Logo } from "@/components/logo";
import { ThemePicker } from "@/components/theme";
import { useFeedToDo } from "@/lib/feed";
import { cn } from "@/lib/utils";

type AdminNavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export const adminNavGroups: readonly {
  label: string;
  items: readonly AdminNavItem[];
}[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/courses", label: "Courses", icon: BookOpen },
      { href: "/admin/past-questions", label: "Past Questions Bank", icon: ScrollText },
      { href: "/admin/review", label: "Review queue", icon: ClipboardCheck },
      { href: "/admin/import", label: "Uploads", icon: FileUp },
      {
        href: "/admin/publish-readiness",
        label: "Quality checks",
        icon: ListChecks,
      },
      {
        href: "/admin/offerings",
        label: "Course offerings",
        icon: GraduationCap,
      },
      {
        href: "/admin/submissions",
        label: "Student submissions",
        icon: ClipboardCheck,
      },
      {
        href: "/admin/course-requests",
        label: "Course requests",
        icon: GraduationCap,
      },
      {
        href: "/admin/challenges",
        label: "Course challenges",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/users", label: "Users", icon: UserPlus },
      {
        href: "/admin/lecturer-applications",
        label: "Lecturer applications",
        icon: GraduationCap,
      },
      { href: "/admin/premium", label: "Premium", icon: BadgeCheck },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/admin/feed", label: "Student feed", icon: MessagesSquare },
      { href: "/admin/reports", label: "Reports", icon: Flag },
      { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
      { href: "/admin/gaps", label: "Topic gaps", icon: ListChecks },
      { href: "/admin/battles", label: "Battles", icon: Swords },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/audit", label: "Audit log", icon: ScrollText },
      { href: "/notification-settings", label: "Notifications", icon: Bell },
    ],
  },
];

const flatAdminNav = adminNavGroups.flatMap((g) => g.items);
const mobileShortcuts = flatAdminNav.filter((item) =>
  ["/admin", "/admin/courses", "/admin/review"].includes(item.href),
);

function isAdminActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand() {
  return (
    <Link href="/admin" aria-label="Senns admin overview" className="shrink-0">
      <Logo className="h-9" />
    </Link>
  );
}

const navLinkClass = (active: boolean) => cn("sidebar-link", active && "is-active");

/** Student feed posts nobody has dealt with yet. */
function ToDoCount({ count, className }: { count: number; className?: string }) {
  if (!count) return null;
  return <span className={cn("admin-count", className)}>{count > 99 ? "99+" : count}<span className="sr-only"> student feed {count === 1 ? "post" : "posts"} to check</span></span>;
}

export function AdminShell({
  children,
  previewPathname,
}: {
  children: ReactNode;
  previewPathname?: string;
}) {
  const actualPathname = usePathname();
  const pathname = previewPathname ?? actualPathname;
  const [menuOpen, setMenuOpen] = useState(false);
  const toDo = useFeedToDo();

  return (
    <div className="admin-workspace min-h-dvh bg-surface-page">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-line bg-surface-card lg:flex">
        <div className="shrink-0 px-5 pt-4">
          <Brand />
          <p className="mt-1.5 text-ink-muted">Admin</p>
        </div>
        <nav
          aria-label="Admin"
          className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-3"
        >
          {adminNavGroups.map((group) => (
            <details
              key={group.label}
              open={
                group.items.some((item) =>
                  isAdminActive(pathname, item.href),
                )
              }
              className="admin-nav-group"
            >
              <summary>
                {group.label}
                {group.label === "Community" ? <ToDoCount count={toDo} className="admin-count-group" /> : null}
                <ChevronRight size={13} aria-hidden />
              </summary>
              <ul className="flex flex-col gap-0.5">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const active = isAdminActive(pathname, href);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={navLinkClass(active)}
                      >
                        <Icon width={20} height={20} strokeWidth={1.8} aria-hidden />
                        <span className="truncate">{label}</span>
                        {href === "/admin/feed" ? <ToDoCount count={toDo} className="ml-auto" /> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </nav>
        <div className="flex shrink-0 flex-col gap-1 border-t border-line px-2 py-3">
          <Link href="/home" className={navLinkClass(false)}>
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            Back to app
          </Link>
          <div className="px-1">
            <AccountPhotoLink showLabel />
          </div>
          <Link
            href="/change-password"
            className="px-3 py-1.5 text-sm font-semibold text-brand-primary hover:underline"
          >
            Change password
          </Link>
          <ThemePicker className="mt-1" />
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-surface-card lg:hidden">
        <div className="mx-auto flex min-h-16 max-w-content items-center justify-between gap-3 px-4 py-2 md:px-5 lg:px-6">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <AccountPhotoLink />
            <button
              type="button"
              aria-label="Open admin menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              className="inline-flex size-11 items-center justify-center rounded-control border border-line text-ink lg:hidden"
            >
              <Menu className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </header>
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="admin-menu max-w-xl gap-3 p-4 sm:p-5">
          <DialogTitle>Admin menu</DialogTitle>
          <DialogDescription>
            Manage your community, learning content, and platform.
          </DialogDescription>
          <nav aria-label="All admin pages" className="grid gap-4">
            {adminNavGroups.map((group) => (
              <section key={group.label}>
                <h2 className="mb-1.5 text-xs font-bold text-ink-muted">
                  {group.label}
                </h2>
                <ul className="grid grid-cols-2 gap-1.5">
                  {group.items.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={
                          isAdminActive(pathname, href) ? "page" : undefined
                        }
                        className={cn(
                          "flex min-h-11 items-center gap-2 rounded-control border px-2.5 py-2 text-sm font-semibold",
                          isAdminActive(pathname, href)
                            ? "border-brand-primary/20 bg-surface-tint text-brand-primary"
                            : "border-line text-ink",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden />
                        <span className="min-w-0 break-words">{label}</span>
                        {href === "/admin/feed" ? <ToDoCount count={toDo} className="ml-auto" /> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
          <div className="border-t border-line pt-3">
            <p className="mb-2 text-sm font-semibold">Appearance</p>
            <ThemePicker />
          </div>
          <Link
            href="/home"
            onClick={() => setMenuOpen(false)}
            className="mt-1 inline-flex min-h-11 items-center gap-2 border-t border-line pt-2 text-sm font-semibold text-brand-primary"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to app
          </Link>
        </DialogContent>
      </Dialog>
      <nav
        aria-label="Admin shortcuts"
        className="admin-mobile-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface-card px-2 pt-1 lg:hidden"
      >
        {mobileShortcuts.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isAdminActive(pathname, href) ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-control text-xs font-semibold",
              isAdminActive(pathname, href)
                ? "bg-surface-tint text-brand-primary"
                : "text-ink-muted",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        ))}
        <button
          type="button"
          aria-label={toDo ? `More admin pages, ${toDo} student feed ${toDo === 1 ? "post" : "posts"} to check` : "More admin pages"}
          aria-haspopup="dialog"
          onClick={() => setMenuOpen(true)}
          className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-control text-xs font-semibold text-ink-muted"
        >
          <span className="relative">
            <Menu className="size-5" aria-hidden />
            <ToDoCount count={toDo} className="absolute -top-1.5 left-3.5" />
          </span>
          More
        </button>
      </nav>

      <main
        id="main"
        tabIndex={-1}
        className="min-w-0 pb-24 lg:pb-8 lg:pl-[232px]"
      >
        <div className="mx-auto w-full max-w-content px-3 py-4 md:px-5 lg:px-6 lg:py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
