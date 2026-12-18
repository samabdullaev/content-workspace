"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { updateItem } from "../items/[itemId]/actions";

export function ApproveButton({ projectId, itemId }: { projectId: string; itemId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button size="sm" disabled={pending} onClick={() => startTransition(async () => void (await updateItem(projectId, itemId, { status: "approved" })))}>
      {pending ? "Approving…" : "Approve"}
    </Button>
  );
}
