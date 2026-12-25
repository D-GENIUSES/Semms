"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, MailCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { type RecoverInput, recoverSchema } from "@semms/core";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { AuthHeading, AuthScreen } from "./auth-heading";

export function RecoverForm() {
  const [sent, setSent] = useState(false);
  const form = useForm<RecoverInput>({ resolver: zodResolver(recoverSchema), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email }) => {
    // The outcome is never revealed, so the form can't be used to discover registered emails.
    await getBrowserSupabase()
      .auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` })
      .catch(() => undefined);
    setSent(true);
  });

  return (
    <AuthScreen title="Reset your password" back="/sign-in">
      <AuthHeading icon={sent ? MailCheck : LockKeyhole} title={sent ? "Check your email" : "Forgot your password?"} description={sent ? undefined : "Enter your email and we will send a link to set a new one."} />
      {sent ? (
        <div className="auth-form">
          <Alert tone="success" role="status">
            If an account exists for that email, we&apos;ve sent a reset link. It may take a few minutes to arrive.
          </Alert>
          <Button variant="outline" block onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="auth-form">
          <Field id="recover-email" label="Email" error={errors.email?.message}>
            <Input type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" {...form.register("email")} />
          </Field>
          <Button type="submit" block loading={isSubmitting}>
            Send link
          </Button>
        </form>
      )}
    </AuthScreen>
  );
}
