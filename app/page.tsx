import Link from "next/link";
import { ArrowRight, CheckCircle2, Shield, Sparkles, Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const bullets = [
  "GitHub OAuth + app webhook ingestion",
  "LLM diff analysis with structured findings",
  "Inline PR review comments via GitHub Review API",
  "BullMQ + Redis for resilient background jobs",
  "Multi-tenant usage limits + Stripe subscriptions",
  "Live operations dashboard with SSE"
];

export default function HomePage() {
  return (
    <main className="grid-noise">
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-12 md:pt-20">
        <div className="section-glass reveal p-8 md:p-12">
          <Badge className="mb-4 border-primary/40 text-primary">ReviewOrbit</Badge>
          <h1 className="font-display text-4xl leading-tight md:text-6xl">
            AI Pull Request Reviews That Ship Like a Senior Engineer
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-muted-foreground">
            Turn every new PR into an automated code review pass that flags bugs, security holes, and quality risks as
            inline comments. Built as a multi-tenant SaaS from day one.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/dashboard">
                Open Live Dashboard <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <a href="https://github.com/new" target="_blank" rel="noreferrer">
                Create GitHub App
              </a>
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Card className="reveal [animation-delay:100ms]">
            <Sparkles className="mb-4 size-6 text-accent" />
            <h3 className="font-display text-xl">AI Findings, Structured</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Every issue includes severity, exact file/line context, explanation, and suggested diff fixes.
            </p>
          </Card>
          <Card className="reveal [animation-delay:180ms]">
            <Workflow className="mb-4 size-6 text-primary" />
            <h3 className="font-display text-xl">Queue-Driven Throughput</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Webhook responses return in milliseconds while BullMQ workers process heavy analysis asynchronously.
            </p>
          </Card>
          <Card className="reveal [animation-delay:260ms]">
            <Shield className="mb-4 size-6 text-foreground" />
            <h3 className="font-display text-xl">SaaS-Ready Security</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Signature-verified webhooks, tenant isolation patterns, and plan-gated usage controls are built in.
            </p>
          </Card>
        </div>

        <Card className="mt-8 reveal [animation-delay:320ms]">
          <h2 className="font-display text-2xl">Core Capabilities Included</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {bullets.map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 px-4 py-3">
                <CheckCircle2 className="size-4 text-primary" />
                <span className="text-sm text-foreground/90">{item}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </main>
  );
}
