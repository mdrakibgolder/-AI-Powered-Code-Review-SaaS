import { DashboardShell } from "@/components/dashboard-shell";

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-8 md:py-10">
      <DashboardShell workspaceSlug="demo" />
    </main>
  );
}
