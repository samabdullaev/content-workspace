import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

// Labels for database enums. The enum values themselves live in the database schema.
export const PROJECT_TYPE_LABELS: Record<Enums["project_type"], string> = {
  personal: "Personal brand",
  startup: "Startup",
  community: "Community",
  other: "Other",
};
