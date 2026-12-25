"use client";

import { useEffect, useState } from "react";
import { useSemmsApi } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { FullPage } from "@/components/ui/full-page";
import { NEW_ORIGIN, OLD_HOSTS, SAVE_FIRST } from "@/lib/site-move";
import { hasItemsToMove, moveOldItems } from "@/lib/student-items";
import { hasUnownedItems } from "@/lib/student-items-old";

type State = "moving" | "sign-in" | "failed" | "scans";
const LONGEST_WAIT = 20_000;

function openNewSite() {
  document.cookie = `${SAVE_FIRST}=; path=/; max-age=0`;
  const { pathname, search, hash } = window.location;
  window.location.replace(NEW_ORIGIN + (pathname === "/moved" ? "/home" : pathname + search + hash));
}

/** Opens a page of the old address that the proxy otherwise replaces with this one. */
function stayFor(path: string) {
  document.cookie = `${SAVE_FIRST}=1; path=/; max-age=1800; samesite=lax; secure`;
  // A full page load, so the proxy sees the cookie.
  window.location.assign(path);
}

/** Exam scans are kept only on the lecturer's device, until they export them. */
function hasExamScans() {
  try { return (JSON.parse(localStorage.getItem("scholau:lecturer:exam-scan:v1") ?? "null")?.records?.length ?? 0) > 0; } catch { return false; }
}

/** Saves notes and planner entries this device still holds, then opens the same page on senns.app. */
export function SiteMoved() {
  const api = useSemmsApi();
  const [state, setState] = useState<State>("moving");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!OLD_HOSTS.includes(window.location.hostname)) { window.location.replace("/home"); return; }
    let stopped = false;
    const finish = (next: State | "done") => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timer);
      if (next === "done") openNewSite(); else setState(next);
    };
    const timer = window.setTimeout(() => finish("failed"), LONGEST_WAIT);
    void (async () => {
      try {
        const { data } = await api.supabase.auth.getSession();
        const owner = data.session?.user.id;
        if (!owner) return finish(hasUnownedItems() ? "sign-in" : hasExamScans() ? "scans" : "done");
        if (hasItemsToMove(owner)) await moveOldItems(api, owner, () => stopped);
        finish(hasItemsToMove(owner) ? "failed" : hasExamScans() ? "scans" : "done");
      } catch { finish("failed"); }
    })();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [api, attempt]);

  if (state === "sign-in") return <FullPage title="Senns moved to senns.app" actions={<>
    <Button block onClick={() => {
      const { pathname, search } = window.location;
      stayFor(`/sign-in?next=${encodeURIComponent(pathname === "/moved" ? "/home" : pathname + search)}`);
    }}>Sign in and save them</Button>
    <Button block variant="secondary" onClick={openNewSite}>Continue without them</Button>
  </>}>
    <p>This device has notes or planner entries that are not in an account yet. Sign in here once to save them. You will sign in again on senns.app.</p>
  </FullPage>;

  if (state === "scans") return <FullPage title="Export your exam scans first" actions={<>
    <Button block onClick={() => stayFor("/lecturer/scan")}>Open exam scans</Button>
    <Button block variant="secondary" onClick={openNewSite}>Continue to senns.app</Button>
  </>}>
    <p>Senns moved to senns.app. Your exam scan results are only on this device, so export them to Excel or Word before you go.</p>
  </FullPage>;

  if (state === "failed") return <FullPage role="alert" title="Some notes are not saved yet" actions={<>
    <Button block onClick={() => { setState("moving"); setAttempt((count) => count + 1); }}>Try again</Button>
    <Button block variant="secondary" onClick={openNewSite}>Continue to senns.app</Button>
  </>}>
    <p>We could not save everything from this device to your account. Check your connection and try again. If you continue, those notes stay on this device at the old address.</p>
  </FullPage>;

  return <FullPage title="Senns moved to senns.app" actions={null}><p>Taking you there now…</p></FullPage>;
}
