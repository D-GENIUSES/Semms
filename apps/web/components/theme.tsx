"use client";

import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Group, IconLead } from "@/components/ui/list";
import { cn } from "@/lib/utils";
import { applyTheme, setTheme, useThemeChoice, watchTheme } from "@/lib/theme";
import type { ThemeChoice } from "@/lib/theme-bootstrap";

const choices: { value: ThemeChoice; label: string; short: string; note: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", short: "Light", note: "White pages, dark text", icon: Sun },
  { value: "dark", label: "Dark", short: "Dark", note: "Easier on the eyes at night", icon: Moon },
  { value: "system", label: "Same as this device", short: "Device", note: "Follows your phone or computer", icon: Monitor },
];

/** Keeps the page and the phone's status bar in the chosen colours. Shows nothing. */
export function ThemeSync() {
  const pathname = usePathname();
  useEffect(() => watchTheme(), []);
  useEffect(() => { applyTheme(); }, [pathname]);
  return null;
}

/** The Appearance page in settings. */
export function ThemeSettings() {
  const choice = useThemeChoice();
  return <Group title="Appearance" note="This applies to this device only.">
    <div role="radiogroup" aria-label="Appearance">
      {choices.map(({ value, label, note, icon }) => <button key={value} type="button" role="radio" aria-checked={choice === value} onClick={() => setTheme(value)} className={cn("row", choice === value && "row-on")}>
        <IconLead icon={icon} tone={choice === value ? "blue" : "grey"} />
        <span className="row-copy"><span className="row-title">{label}</span><span className="row-sub">{note}</span></span>
        {choice === value ? <Check className="text-brand-primary" size={20} aria-hidden /> : null}
      </button>)}
    </div>
  </Group>;
}

/** The same three choices in one line, for menus and page ends. */
export function ThemePicker({ className }: { className?: string }) {
  const choice = useThemeChoice();
  return <div role="radiogroup" aria-label="Appearance" className={cn("theme-picker", className)}>
    {choices.map(({ value, label, short, icon: Icon }) => <button key={value} type="button" role="radio" aria-checked={choice === value} aria-label={label} title={label} onClick={() => setTheme(value)}><Icon size={16} strokeWidth={1.9} aria-hidden />{short}</button>)}
  </div>;
}
