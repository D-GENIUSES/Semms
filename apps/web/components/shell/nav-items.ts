import {
  NavBattlesIcon,
  NavHomeIcon,
  NavStudyIcon,
  NavProfileIcon,
} from "./nav-icons";

export const studentNav = [
  { href: "/home", label: "Home", icon: NavHomeIcon },
  { href: "/study", label: "Study", icon: NavStudyIcon },
  { href: "/battles", label: "Play", icon: NavBattlesIcon },
  { href: "/profile", label: "Profile", icon: NavProfileIcon },
] as const;

export function isActive(pathname: string, href: string) {
  if (href === "/home" && pathname === "/feed") return true;
  if (href === "/study" && /^\/(classrooms|courses|course-quizzes)(\/|$)/.test(pathname)) return true;
  if (href === "/battles" && (pathname.startsWith("/play/") || pathname.startsWith("/leaderboard"))) return true;
  if (href === "/profile" && /^\/(social|people)(\/|$)/.test(pathname)) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}
