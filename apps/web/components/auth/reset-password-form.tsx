"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { type ResetPasswordInput, resetPasswordSchema } from "@semms/core";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/input";
import { Spinner } from "@/components/ui/states";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { authErrorMessage } from "./auth-errors";
import { AuthHeading, AuthScreen } from "./auth-heading";

type SessionStatus = "checking" | "none" | "ready";

export function ResetPasswordForm({ changing = false }: { changing?: boolean }) {
  const router = useRouter();
  const [session, setSession] = useState<SessionStatus>("checking");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const form = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: "", confirm: "" } });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    const supabase = getBrowserSupabase();
    let active = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active) setSession((s) => (s === "ready" ? s : data.user ? "ready" : "none"));
      })
      .catch(() => {
        if (active) setSession((s) => (s === "ready" ? s : "none"));
      });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      if (active && s) setSession("ready");
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setError(null);
    let authError;
    try { ({ error: authError } = await getBrowserSupabase().auth.updateUser({ password })); }
    catch { setError("Your password could not be saved. Please try again."); return; }
    if (authError) {
      setError(authErrorMessage(authError));
      return;
    }
    form.reset();
    setSaved(true);
    router.refresh();
  });

  const title = changing ? "Change password" : "Set a new password";
  const back = changing ? "/profile" : "/sign-in";

  if (session === "checking") return <AuthScreen title={title} back={back}>
    <Spinner label={changing ? "Checking your session..." : "Checking your reset link..."} />
  </AuthScreen>;

  if (session === "none") return <AuthScreen title={title} back={back}>
    <AuthHeading icon={LockKeyhole} title={changing ? "Your session has expired" : "This link no longer works"} description={changing ? "Sign in again to change your password." : "Request a new link and open it on this device."} />
    <Button asChild block><Link href={changing ? "/sign-in?next=%2Fchange-password" : "/recover"}>{changing ? "Sign in" : "Request a new link"}</Link></Button>
  </AuthScreen>;

  if (saved) return <AuthScreen title={title}>
    <div role="status"><AuthHeading icon={Check} title="Password updated" description="Your new password is ready to use the next time you sign in." /></div>
    <Button asChild block><Link href="/auth/continue">Continue to your account</Link></Button>
  </AuthScreen>;

  return (
    <AuthScreen title={title} back={back}>
      <AuthHeading icon={LockKeyhole} title="Choose a new password" />
      <form onSubmit={onSubmit} noValidate className="auth-form">
        {error ? <Alert tone="error" role="alert">{error}</Alert> : null}
        <Field id="reset-password" label="New password" hint="At least 8 characters." error={errors.password?.message}>
          <PasswordInput autoComplete="new-password" {...form.register("password")} />
        </Field>
        <Field id="reset-confirm" label="Repeat new password" error={errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" {...form.register("confirm")} />
        </Field>
        <Button type="submit" block loading={isSubmitting}>Save password</Button>
      </form>
    </AuthScreen>
  );
}
