"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfileName } from "../actions";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const changed = value.trim() !== name;

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      setError(undefined);
      const res = await updateProfileName(value);
      if (res.error) return setError(res.error);
      toast.success("Name saved");
    });
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>You</CardTitle>
        <CardDescription>Your name shows to teammates on every brand you work on.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-name">Name</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="profile-name"
                value={value}
                maxLength={80}
                onChange={(e) => setValue(e.target.value)}
                aria-invalid={error ? true : undefined}
                className="max-w-sm"
              />
              <Button type="submit" disabled={pending || !changed || !value.trim()}>
                {pending ? "Saving…" : "Save"}
              </Button>
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input id="profile-email" value={email} readOnly disabled className="max-w-sm" />
            <p className="text-xs text-muted-foreground">You sign in with this email.</p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
