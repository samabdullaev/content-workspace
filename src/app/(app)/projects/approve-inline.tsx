"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { approveItem } from "./actions";

export function ApproveInline({ itemId, title }: { itemId: string; title: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      className="max-sm:h-11 max-sm:flex-1"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await approveItem(itemId);
          if (res.error) toast.error(res.error);
          else toast.success(`Approved: ${title}`, { description: "It's ready to publish." });
        })
      }
    >
      {pending ? "Approving…" : "Approve"}
    </Button>
  );
}
