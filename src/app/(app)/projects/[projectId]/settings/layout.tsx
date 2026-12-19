import { Suspense } from "react";
import { SettingsFrame } from "@/components/app/settings-frame";

async function Frame({ params, children }: { params: LayoutProps<"/projects/[projectId]/settings">["params"]; children: React.ReactNode }) {
  const { projectId } = await params;
  return <SettingsFrame brandId={projectId}>{children}</SettingsFrame>;
}

// Brand settings: General, Team, Autopilot. Account-level pages live under /account and share SettingsFrame.
export default function BrandSettingsLayout({ params, children }: LayoutProps<"/projects/[projectId]/settings">) {
  return (
    <Suspense fallback={null}>
      <Frame params={params}>{children}</Frame>
    </Suspense>
  );
}
