"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import type { SemmsApi } from "@semms/api";
import { type AnalyticsAdapter, noopAnalytics } from "@semms/core";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { createUsageCounter } from "@/lib/usage-counts";

/** Counts feature use for signed-in people in our own database. No outside service, no session replay. */
const AnalyticsContext = createContext<AnalyticsAdapter>(noopAnalytics);

export function AnalyticsProvider({ api, children }: { api: SemmsApi; children: ReactNode }) {
  const pathname = usePathname();
  const [counter] = useState(() => createUsageCounter(async (counts) => {
    const { data } = await getBrowserSupabase().auth.getSession();
    if (data.session) await api.recordUsage(counts);
  }));
  useEffect(() => { counter.open(pathname); }, [counter, pathname]);
  useEffect(() => {
    const send = () => void counter.flush();
    const hidden = () => { if (document.visibilityState === "hidden") send(); };
    const timer = window.setInterval(send, 5 * 60_000);
    document.addEventListener("visibilitychange", hidden);
    const { data } = getBrowserSupabase().auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") counter.identify(null); });
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", hidden);
      data.subscription.unsubscribe();
    };
  }, [counter]);
  return <AnalyticsContext.Provider value={counter}>{children}</AnalyticsContext.Provider>;
}

export function useAnalytics(): AnalyticsAdapter {
  return useContext(AnalyticsContext);
}
