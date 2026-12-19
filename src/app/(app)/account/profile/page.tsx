import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { createClient } from "@/lib/supabase/server";
import { AccountShell, AccountSkeleton } from "../account-shell";
import { ProfileForm } from "./profile-form";

async function Profile() {
  const { userId, user } = await loadWorkspace();
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("full_name").eq("id", userId).single();
  if (error) throw new Error(error.message);
  return <ProfileForm name={data.full_name ?? ""} email={user.email} />;
}

export default function ProfilePage({ searchParams }: PageProps<"/account/profile">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountShell searchParams={searchParams}>
        <PageHeader title="Profile" description="Settings here are yours, across all brands." />
        <Suspense fallback={<Skeleton className="h-56 rounded-2xl" />}>
          <Profile />
        </Suspense>
      </AccountShell>
    </Suspense>
  );
}
