import { PlanSection } from "@/app/(app)/account/sections";

// Settings → Plan & credits inside a brand: same page as /account/plan, but in the brand's Settings layout,
// so the sidebar and Settings nav stay in place.
export default function Page() {
  return <PlanSection />;
}
