"use client";

import { useSyncExternalStore } from "react";
import { THEME_COLORS, THEME_KEY, type ThemeChoice } from "./theme-bootstrap";

const listeners = new Set<() => void>();
// Keeps the choice for this visit when the browser refuses to store anything.
let unsaved: ThemeChoice | null = null;

export function readTheme(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "system" || saved === "light") return saved;
  } catch {}
  return unsaved ?? "light";
}

const deviceIsDark = () => matchMedia("(prefers-color-scheme: dark)").matches;

/** Puts the saved choice on the page, including the colour of the phone's status bar. */
export function applyTheme() {
  const choice = readTheme();
  const theme = choice === "system" ? (deviceIsDark() ? "dark" : "light") : choice;
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach((tag) => {
    if (tag.getAttribute("content") !== THEME_COLORS[theme]) tag.setAttribute("content", THEME_COLORS[theme]);
  });
}

export function setTheme(choice: ThemeChoice) {
  unsaved = choice;
  try { localStorage.setItem(THEME_KEY, choice); } catch {}
  applyTheme();
  listeners.forEach((listener) => listener());
}

/** Follows changes made in another tab or in the device's own settings. */
export function watchTheme() {
  const device = matchMedia("(prefers-color-scheme: dark)");
  const update = () => { applyTheme(); listeners.forEach((listener) => listener()); };
  const stored = (event: StorageEvent) => { if (event.key === THEME_KEY || event.key === null) update(); };
  device.addEventListener("change", update);
  window.addEventListener("storage", stored);
  return () => {
    device.removeEventListener("change", update);
    window.removeEventListener("storage", stored);
  };
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export function useThemeChoice() {
  return useSyncExternalStore<ThemeChoice>(subscribe, readTheme, () => "light");
}
