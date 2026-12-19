import { TelegramSection } from "@/app/(app)/account/sections";

// Settings → Telegram notifications inside a brand: same page as /account/telegram, but in the brand's Settings layout,
// so the sidebar and Settings nav stay in place.
export default function Page() {
  return <TelegramSection />;
}
