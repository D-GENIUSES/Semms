import Link from "next/link";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { AuthScreen } from "./auth-heading";
import { authHref, type AuthContext } from "./auth-navigation";
import { GoogleSignIn } from "./google-sign-in";

export function AuthMethodOptions({ mode, context }: { mode: "sign-in" | "sign-up"; context: AuthContext }) {
  const signup = mode === "sign-up";
  return <AuthScreen title={signup ? "Create account" : "Sign in"} back={signup ? authHref("/sign-up", context) : "/home"}>
    <div className="auth-heading"><Logo className="h-14" /><h2>{signup ? "Join Senns" : "Welcome back"}</h2></div>
    <div className="auth-form">
      <Button asChild block><Link href={authHref(signup ? "/sign-up" : "/sign-in", context, { role: signup ? "student" : undefined, method: "email" })}><Mail aria-hidden="true" />Continue with email</Link></Button>
      <GoogleSignIn next={context.next} mode={mode} label="Continue with Google" />
    </div>
    <p className="auth-foot">{signup ? "Already have an account?" : "New to Senns?"} <Link href={authHref(signup ? "/sign-in" : "/sign-up", context)}>{signup ? "Sign in" : "Create account"}</Link></p>
  </AuthScreen>;
}
