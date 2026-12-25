export type ThemeChoice = "light" | "dark" | "system";

/** Saved on the device, so a phone and a laptop can differ. Nothing saved means light. */
export const THEME_KEY = "senns.theme";
export const THEME_COLORS = { light: "#FFFFFF", dark: "#1B1D20" } as const;

/** Runs in the document head, so a dark page never flashes white first. */
export const THEME_BOOTSTRAP = `(()=>{let t="light";try{const s=localStorage.getItem("${THEME_KEY}");if(s==="dark"||s==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)t="dark";}catch{}document.documentElement.dataset.theme=t;if(t==="dark")document.addEventListener("DOMContentLoaded",()=>document.querySelectorAll("meta[name=theme-color]").forEach(m=>m.setAttribute("content","${THEME_COLORS.dark}")));})();`;
