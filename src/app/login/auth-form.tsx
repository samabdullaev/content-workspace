"use client";

import { useActionState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, signUp, type AuthState } from "./actions";

type Mode = "sign-in" | "sign-up";

export function AuthForm({ mode, next }: { mode: Mode; next?: string }) {
  const action = mode === "sign-in" ? signIn : signUp;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const t = useT();

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {mode === "sign-up" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${mode}-name`}>{t("Your name")}</Label>
          <Input id={`${mode}-name`} name="fullName" autoComplete="name" required />
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${mode}-email`}>{t("Email")}</Label>
        <Input id={`${mode}-email`} name="email" type="email" autoComplete="email" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${mode}-password`}>{t("Password")}</Label>
        <Input
          id={`${mode}-password`}
          name="password"
          type="password"
          minLength={8}
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          aria-describedby={mode === "sign-up" ? `${mode}-password-hint` : undefined}
          required
        />
        {mode === "sign-up" ? (
          <p id={`${mode}-password-hint`} className="text-xs text-muted-foreground">
            {t("At least 8 characters.")}
          </p>
        ) : null}
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t(pending ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account")}
      </Button>
    </form>
  );
}
