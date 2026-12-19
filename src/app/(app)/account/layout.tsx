import { Suspense } from "react";
import { AccountChrome, AccountSkeleton } from "./account-shell";

// One layout for every /account page: the sidebar and Settings nav load once and stay while you move between them.
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountChrome>{children}</AccountChrome>
    </Suspense>
  );
}
