import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, Presentation } from "lucide-react";
import { Logo } from "@/components/logo";
import { IconLead, Row } from "@/components/ui/list";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { LecturerSignUpForm } from "@/components/auth/lecturer-sign-up-form";
import { AuthScreen } from "@/components/auth/auth-heading";
import { param, type SearchParams } from "@/components/auth/params";
import { authContext, authHref } from "@/components/auth/auth-navigation";
import { AuthMethodOptions } from "@/components/auth/auth-method-options";
import { AuthNotices } from "@/components/auth/auth-notices";

export const metadata: Metadata = {
  title: "Create a Senns account",
  description: "Create a Senns student account to study, practise and compete, or apply for lecturer access.",
  alternates: { canonical: "https://scholau.com/sign-up" },
  robots: { index: true, follow: true },
};
export default async function SignUpPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const role = param(sp.role);
  const context = authContext(sp);
  const email = param(sp.method) === "email";
  if (role === "student") return <>
    <AuthNotices {...context} />
    {email ? <SignUpForm next={context.next} context={context} /> : <AuthMethodOptions mode="sign-up" context={context} />}
  </>;
  if (role === "lecturer") return <><AuthNotices {...context} /><LecturerSignUpForm /></>;
  return <AuthScreen title="Create account" back="/home">
    <div className="auth-heading"><Logo className="h-14" /><h2>How will you use Senns?</h2></div>
    <div className="auth-choices" aria-label="Choose an account type">
      <Row href={authHref("/sign-up", context, { role: "student" })} lead={<IconLead icon={GraduationCap} tone="blue" />} title="I'm a student" sub="Study, practise and track your progress" />
      <Row href={authHref("/sign-up", context, { role: "lecturer" })} lead={<IconLead icon={Presentation} tone="teal" />} title="I'm a lecturer" sub="Apply for access to teach on Senns" />
    </div>
    <p className="auth-foot">Already have an account? <Link href={authHref("/sign-in", context)}>Sign in</Link></p>
  </AuthScreen>;
}
