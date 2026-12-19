import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { APP_URL } from "@/lib/telegram-bot";
import { AccountShell, AccountSkeleton } from "../account-shell";
import { ConnectPanel } from "./agents-view";

export default function AgentsPage({ searchParams }: PageProps<"/account/agents">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountShell searchParams={searchParams}>
        <PageHeader
          title="AI agents"
          description="Let your own AI assistant (Claude Code, Cursor, Claude Desktop or any MCP client) plan, draft and schedule posts with your brand brain."
        />
        <ConnectPanel mcpUrl={`${APP_URL}/api/mcp`} freshKey={null} />
      </AccountShell>
    </Suspense>
  );
}
