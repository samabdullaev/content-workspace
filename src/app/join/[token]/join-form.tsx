"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { acceptInvite, type JoinState } from "./actions";

export function JoinForm({ token, brandName }: { token: string; brandName: string }) {
  const [state, formAction, pending] = useActionState<JoinState, FormData>(acceptInvite, {});
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Joining…" : `Join ${brandName}`}
      </Button>
    </form>
  );
}
