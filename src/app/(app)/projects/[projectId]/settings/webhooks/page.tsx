import { WebhooksSection } from "@/app/(app)/account/sections";

// Settings → Webhooks inside a brand: same page as /account/webhooks, but in the brand's Settings layout,
// so the sidebar and Settings nav stay in place.
export default function Page() {
  return <WebhooksSection />;
}
