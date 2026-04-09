import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { canConsumeReview } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { reviewQueue } from "@/lib/jobs/queue";

function verifyGitHubSignature(body: string, signatureHeader: string | null) {
  if (!signatureHeader || !process.env.GITHUB_WEBHOOK_SECRET) {
    return false;
  }

  const expected = `sha256=${crypto
    .createHmac("sha256", process.env.GITHUB_WEBHOOK_SECRET)
    .update(body)
    .digest("hex")}`;

  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyGitHubSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = request.headers.get("x-github-event");
  const payload = JSON.parse(rawBody) as {
    action: string;
    pull_request?: {
      number: number;
      head: { sha: string };
      base: { repo: { id: number; name: string; owner: { login: string } } };
    };
    repository?: {
      id: number;
      name: string;
      full_name: string;
      owner: { login: string };
    };
    installation?: { id: number };
  };

  if (event === "pull_request" && payload.action === "opened" && payload.pull_request && payload.repository) {
    const repository = await prisma.repository.findUnique({
      where: { githubRepoId: BigInt(payload.repository.id) }
    });

    if (!repository) {
      return NextResponse.json({ ok: true, message: "Repository not connected" });
    }

    const allowed = await canConsumeReview(repository.workspaceId);
    if (!allowed.allowed) {
      return NextResponse.json({ ok: true, skipped: allowed.reason });
    }

    await reviewQueue.add("analyze-pr", {
      workspaceId: repository.workspaceId,
      repositoryId: repository.id,
      owner: payload.repository.owner.login,
      repo: payload.repository.name,
      pullNumber: payload.pull_request.number
    });
  }

  return NextResponse.json({ ok: true });
}
