import type { ReactNode } from "react";
import { requireSession } from "@/lib/session";
import { StandaloneScreen } from "@/components/shell/screen-bar";
import { ServiceUnavailable } from "@/components/service-unavailable";

export default async function ChallengeLayout({ children }: { children: ReactNode }) {
  const session = await requireSession("/challenges/");
  if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;
  return <StandaloneScreen title="Challenges" back={session.profile.roles.includes("lecturer") ? "/lecturer" : "/home"}>{children}</StandaloneScreen>;
}
