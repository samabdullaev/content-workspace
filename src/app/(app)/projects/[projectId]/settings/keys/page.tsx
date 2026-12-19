import { KeysSection } from "@/app/(app)/account/sections";

// Settings → API keys inside a brand: same page as /account/keys, but in the brand's Settings layout,
// so the sidebar and Settings nav stay in place.
export default function Page() {
  return <KeysSection />;
}
