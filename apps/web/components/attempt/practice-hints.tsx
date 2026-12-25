"use client";

import { Lightbulb } from "lucide-react";
import { useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/math/math-text";

/** Hint text is separately approved. Correct answers and full explanations are never requested. */
export function PracticeHints({ attemptId, questionVersionId }: { attemptId: string; questionVersionId: string }) {
  const [hints, setHints] = useState<string[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function nextHint() {
    if (busy || (total !== null && hints.length >= total)) return;
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await getBrowserSupabase().rpc("get_practice_hint_v1", {
        p_attempt_id: attemptId,
        p_question_version_id: questionVersionId,
        p_step: hints.length + 1,
      });
      if (error) throw error;
      setTotal(data?.hint_count ?? 0);
      if (data?.hint) setHints(previous => [...previous, data.hint]);
      else setMessage("There are no hints for this question yet.");
    } catch {
      setMessage("Could not load this hint. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="stage-hints" aria-label="Practice hints">
      {hints.length ? <ol>
        {hints.map((hint, index) => <li key={index}><MathText text={hint} /></li>)}
      </ol> : null}
      {total === null || hints.length < total ? (
        <Button size="sm" variant="outline" loading={busy} onClick={() => void nextHint()}><Lightbulb aria-hidden /> {hints.length ? "Next hint" : "Hint"}</Button>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
    </aside>
  );
}
