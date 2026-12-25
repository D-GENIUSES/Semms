"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Versus } from "@/components/battle/versus";
import { Button } from "@/components/ui/button";
import { CenterStage, FooterBar, Screen } from "@/components/ui/list";

const steps = [
  { label: "Match up", description: "Two players are matched." },
  { label: "Timed rounds", description: "Each round has a time limit." },
  { label: "Result", description: "The final score is shown." },
];

type Phase = "ready" | "match" | "round" | "result";

export function GuestBattles() {
  const [phase, setPhase] = useState<Phase>("ready");
  const running = phase === "match" || phase === "round";
  const activeStep = phase === "match" ? 0 : phase === "round" ? 1 : phase === "result" ? 2 : -1;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setPhase(phase === "match" ? "round" : "result"), phase === "match" ? 1800 : 4200);
    return () => window.clearTimeout(timer);
  }, [phase, running]);

  return (
    <Screen narrow>
      <CenterStage>
        <h1>Quiz battles</h1>
        <p>Answer the same questions as a classmate, against the clock.</p>
        <Versus left={{ name: "You" }} right={{ name: "Classmate" }} />
        <ol className="battle-steps" aria-label="How a battle works">
          {steps.map(({ label, description }, index) => (
            <li key={label} aria-current={index === activeStep ? "step" : undefined}><strong>{label}</strong><span>{description}</span></li>
          ))}
        </ol>
        <div role="status" className="min-h-12 font-semibold motion-reduce:hidden">
          {phase === "match" && "Match found"}
          {phase === "round" && "Round 2 of 5"}
          {phase === "result" && "You win 4 to 3"}
          {phase === "round" && <div className="stage-progress mt-2 w-48" aria-hidden><span className="guest-battle-time origin-left" style={{ width: "100%" }} /></div>}
        </div>
        <button type="button" className="text-action motion-reduce:hidden" aria-disabled={running} onClick={() => { if (!running) setPhase("match"); }}>
          {running ? "Playing" : phase === "result" ? "Watch again" : "Watch a sample battle"}
        </button>
      </CenterStage>
      <FooterBar><Button asChild><Link href="/sign-in?next=%2Fbattles">Sign in to battle</Link></Button></FooterBar>
    </Screen>
  );
}
