import type { Metadata } from "next";
import { type SearchParams } from "@/components/auth/params";
import { SignInForm } from "@/components/auth/sign-in-form";
import { authContext } from "@/components/auth/auth-navigation";
import { AuthNotices } from "@/components/auth/auth-notices";

export const metadata: Metadata = {
  title: "Sign in to Senns",
  description: "Sign in to Senns to continue your university courses, practice tests and quiz battles.",
  alternates: { canonical: "https://scholau.com/sign-in" },
  robots: { index: true, follow: true },
};

export default async function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const context = authContext(sp);
  return <>
    <AuthNotices {...context} />
    <SignInForm next={context.next} context={context} />
  </>;
}
