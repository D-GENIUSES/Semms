import { Bell, BookOpen, FileText, GraduationCap, LifeBuoy, LockKeyhole, Moon, Settings, type LucideIcon } from "lucide-react";
import type { Tone } from "@/components/ui/list";

type Entry = { id: string; label: string; icon: LucideIcon; tone: Tone };

export const PROFILE_ACCOUNT = [
  { id: "academic", label: "Academic details", icon: GraduationCap, tone: "teal" },
  { id: "account", label: "Account and privacy", icon: Settings, tone: "grey" },
  { id: "notifications", label: "Notifications", icon: Bell, tone: "amber" },
  { id: "appearance", label: "Appearance", icon: Moon, tone: "grey" },
  { id: "courses", label: "Request a course", icon: BookOpen, tone: "blue" },
] as const satisfies readonly Entry[];

export const PROFILE_MORE = [
  { id: "security", label: "Password and security", icon: LockKeyhole, tone: "grey" },
  { id: "support", label: "Get help", icon: LifeBuoy, tone: "blue" },
  { id: "legal", label: "Terms and privacy", icon: FileText, tone: "grey" },
] as const satisfies readonly Entry[];

export const PROFILE_SETTINGS = [...PROFILE_ACCOUNT, ...PROFILE_MORE];
export type ProfileSettingsSection = (typeof PROFILE_SETTINGS)[number]["id"];
