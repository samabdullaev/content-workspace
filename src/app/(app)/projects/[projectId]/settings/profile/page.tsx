import { ProfileSection } from "@/app/(app)/account/sections";

// Settings → Profile inside a brand: same page as /account/profile, but in the brand's Settings layout,
// so the sidebar and Settings nav stay in place.
export default function Page() {
  return <ProfileSection />;
}
