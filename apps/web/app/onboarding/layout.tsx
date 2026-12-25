import type { ReactNode } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ServiceUnavailable } from "@/components/service-unavailable";
import { StandaloneScreen } from "@/components/shell/screen-bar";
import { requireSession } from "@/lib/session";

export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  // requireSession, not requireOnboardedSession: this is where un-onboarded users are sent.
  const session = await requireSession("/onboarding");
  if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;
  return (
    <StandaloneScreen title="Your studies" footer={<footer className="onboarding-footer"><Link href="/change-password">Change password</Link><Link href="/account/photo">Profile photo</Link><SignOutButton /></footer>}>
      {children}
    </StandaloneScreen>
  );
}
