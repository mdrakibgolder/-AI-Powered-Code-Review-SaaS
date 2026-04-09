"use client";

import useSWR from "swr";
import { AlertTriangle, GitPullRequest, Loader2, ShieldCheck, Sparkle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type DashboardData = {
  workspace: {
    slug: string;
    name: string;
    plan: "FREE" | "PRO";
    monthlyReviewLimit: number;
    reviewsConsumed: number;
  };
  metrics: {
    reviewsLast30d: number;
    openFindingsLast30d: number;
    criticalFindings: number;
  };
  reviews: Array<{
    id: string;
    title: string;
    status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
    githubPrNumber: number;
    createdAt: string;
    repository: { fullName: string };
    findings: Array<{
      id: string;
      severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
      title: string;
      filePath: string;
      lineNumber: number;
    }>;
  }>;
};

function metricTone(label: string) {
  if (label.includes("Critical")) return "text-accent";
  return "text-primary";
}

export function DashboardShell({ workspaceSlug = "demo" }: { workspaceSlug?: string }) {
  const [events, setEvents] = useState<string[]>([]);
  const { data, isLoading, mutate } = useSWR<DashboardData>(
    `/api/dashboard/overview?workspaceSlug=${workspaceSlug}`,
    fetcher,
    { refreshInterval: 15000 }
  );

  useEffect(() => {
    const eventSource = new EventSource("/api/events");

    const handler = (event: MessageEvent<string>) => {
      const parsed = JSON.parse(event.data) as { reviewId?: string; findingsCount?: number };
      const text = `Live event: ${event.type} ${parsed.reviewId ?? ""}${
        parsed.findingsCount ? ` (${parsed.findingsCount} findings)` : ""
      }`;
      setEvents((prev) => [text, ...prev].slice(0, 5));
      mutate();
    };

    eventSource.addEventListener("review:running", handler);
    eventSource.addEventListener("review:completed", handler);
    eventSource.addEventListener("review:failed", handler);

    return () => {
      eventSource.close();
    };
  }, [mutate]);

  const metrics = useMemo(() => {
    if (!data) return [];
    return [
      { label: "Reviews (30d)", value: data.metrics.reviewsLast30d },
      { label: "Open Findings", value: data.metrics.openFindingsLast30d },
      { label: "Critical Findings", value: data.metrics.criticalFindings }
    ];
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return <p className="text-muted-foreground">No workspace data found. Create one in Prisma and refresh.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="section-glass p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl">{data.workspace.name}</h1>
            <p className="mt-2 text-sm text-muted-foreground">Workspace slug: {data.workspace.slug}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="border-primary/30 text-primary">Plan: {data.workspace.plan}</Badge>
            <Button
              variant="outline"
              onClick={async () => {
                const response = await fetch("/api/billing/checkout", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ workspaceSlug: data.workspace.slug })
                });
                const checkout = (await response.json()) as { url?: string };
                if (checkout.url) window.location.href = checkout.url;
              }}
            >
              Upgrade to Pro
            </Button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkle className="size-4 text-accent" />
          {data.workspace.reviewsConsumed}/{data.workspace.monthlyReviewLimit} reviews consumed this month
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {metrics.map((metric) => (
          <Card key={metric.label}>
            <p className="text-xs uppercase tracking-[0.09em] text-muted-foreground">{metric.label}</p>
            <p className={`mt-3 font-display text-3xl ${metricTone(metric.label)}`}>{metric.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <GitPullRequest className="size-4 text-primary" />
            <h2 className="font-display text-xl">Recent Pull Request Reviews</h2>
          </div>

          <div className="space-y-3">
            {data.reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reviews yet. Open a PR in a connected repository.</p>
            ) : (
              data.reviews.map((review) => (
                <div key={review.id} className="rounded-2xl border border-border/60 bg-background/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">#{review.githubPrNumber} {review.title}</p>
                    <Badge>{review.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{review.repository.fullName}</p>
                  <div className="mt-3 space-y-2">
                    {review.findings.slice(0, 3).map((finding) => (
                      <div key={finding.id} className="rounded-xl border border-border/50 px-3 py-2 text-sm">
                        <span className="font-semibold">{finding.severity}:</span> {finding.title} ({finding.filePath}:{finding.lineNumber})
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="size-4 text-accent" />
            <h2 className="font-display text-xl">Live Job Feed</h2>
          </div>
          <div className="space-y-2">
            {events.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertTriangle className="size-4" />
                Waiting for webhook events...
              </div>
            ) : (
              events.map((event) => (
                <p key={event} className="rounded-xl border border-border/60 bg-background/70 px-3 py-2 text-xs">
                  {event}
                </p>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
