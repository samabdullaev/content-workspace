"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocale, useT } from "@/components/i18n/i18n-provider";
import { LOCALES, LOCALE_LABELS, type Locale } from "@/lib/i18n/config";
import { setUiLanguage } from "@/lib/i18n/actions";
import { makeT } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { updateProfileName } from "../actions";

/** Interface language: menus and buttons only. Saved on the profile (setUiLanguage), so it follows you to other devices. */
function LanguageRow() {
  const t = useT();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  function pick(next: Locale) {
    if (next === locale) return;
    startTransition(async () => {
      const res = await setUiLanguage(next);
      if (res.error) return void toast.error(res.error);
      // The toast is in the language just picked.
      toast.success(makeT(next)("Interface language saved"));
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id="profile-language" className="text-sm font-medium">
        {t("Interface language")}
      </span>
      <div role="radiogroup" aria-labelledby="profile-language" className="inline-flex w-fit rounded-lg border bg-card p-0.5">
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            lang={l}
            aria-checked={locale === l}
            disabled={pending}
            onClick={() => pick(l)}
            className={cn(
              "h-8 cursor-pointer rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default",
              locale === l ? "bg-foreground text-background" : "text-foreground hover:bg-foreground/[0.04]",
            )}
          >
            {LOCALE_LABELS[l]}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("Menus and buttons. Posts are written in your brand's language.")}</p>
    </div>
  );
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const t = useT();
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
      toast.success(t("Name saved"));
    });
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>{t("You")}</CardTitle>
        <CardDescription>{t("Your name shows to teammates on every brand you work on.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-name">{t("Name")}</Label>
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
                {pending ? t("Saving…") : t("Save")}
              </Button>
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-email">{t("Email")}</Label>
            <Input id="profile-email" value={email} readOnly disabled className="max-w-sm" />
            <p className="text-xs text-muted-foreground">{t("You sign in with this email.")}</p>
          </div>
          <LanguageRow />
        </form>
      </CardContent>
    </Card>
  );
}
