import "server-only";
import { revalidatePath } from "next/cache";

/** Refreshes every brand settings page (each is its own URL under /settings). */
export function revalidateBrandSettings(projectId: string) {
  for (const page of ["general", "team", "autopilot"]) revalidatePath(`/projects/${projectId}/settings/${page}`);
}
