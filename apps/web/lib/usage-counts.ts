import type { AnalyticsAdapter } from "@semms/core";

/** The part of the app an address belongs to, such as "open_study_mistakes". Never an id or anything typed. */
export function sectionEvent(pathname: string): string {
  const [first = "home", second] = pathname.split("/").filter(Boolean);
  const words = [first, first === "study" || first === "lecturer" || first === "admin" ? second : undefined];
  return `open_${words.filter((word) => word && /^[a-z-]{2,24}$/.test(word)).join("_").replaceAll("-", "_")}`.slice(0, 40);
}

/**
 * Counts which features people use and sends the totals now and then, so one visit makes one or two small
 * requests. Only names and numbers leave the device: ids and scores inside an event are dropped here.
 */
export function createUsageCounter(send: (counts: Record<string, number>) => Promise<unknown>): AnalyticsAdapter & { open(pathname: string): void; flush(): Promise<void> } {
  let counts: Record<string, number> = {};
  const add = (name: string) => { counts[name] = (counts[name] ?? 0) + 1; };
  return {
    identify(user) { if (!user) counts = {}; },
    track(event) { add(event.name); },
    open(pathname) { add(sectionEvent(pathname)); },
    async flush() {
      if (!Object.keys(counts).length) return;
      const batch = counts;
      counts = {};
      // Counts are only for planning. A failed send is dropped, never shown to the person.
      await send(batch).catch(() => undefined);
    },
  };
}
