"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createTelegramLink, disconnectTelegram } from "./actions";

type Props = {
  link: { enabled: boolean; linkedAt: string } | null;
};

export function TelegramCard({ link }: Props) {
  const router = useRouter();
  const [url, setUrl] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function connect() {
    startTransition(async () => {
      const res = await createTelegramLink();
      if (res.error || !res.url) return void toast.error(res.error ?? "Couldn't create a link.");
      setUrl(res.url);
    });
  }

  function disconnect() {
    startTransition(async () => {
      const res = await disconnectTelegram();
      if (res.error) return void toast.error(res.error);
      setUrl(null);
      toast.success("Telegram disconnected.");
      router.refresh();
    });
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Telegram
          {link ? <Badge variant="secondary">{link.enabled ? "Connected" : "Connected, notifications off"}</Badge> : null}
        </CardTitle>
        <CardDescription>
          Get review requests with an Approve button, approvals and failed posts in Telegram. Send the bot any text or
          forwarded post to save it as an idea. Nothing is sent between 22:00 and 08:00 Tashkent time.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {link ? (
          <>
            <p className="text-sm text-muted-foreground">
              Connected on{" "}
              {new Date(link.linkedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.
              {link.enabled ? " Send /stop to the bot to pause notifications." : " Send /start to the bot to turn notifications back on."}
            </p>
            <div>
              <Button variant="destructive" disabled={pending} onClick={disconnect}>
                Disconnect
              </Button>
            </div>
          </>
        ) : url ? (
          <>
            <p className="text-sm text-muted-foreground">
              Open the bot and press <strong>Start</strong>. The link works once, for 10 minutes.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button render={<a href={url} target="_blank" rel="noopener noreferrer" />}>Open Telegram</Button>
              <Button variant="outline" onClick={() => router.refresh()}>
                I pressed Start
              </Button>
            </div>
          </>
        ) : (
          <div>
            <Button disabled={pending} onClick={connect}>
              Connect Telegram
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
