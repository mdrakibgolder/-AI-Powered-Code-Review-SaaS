import { prisma } from "@/lib/db";
import { emitRealtimeEvent } from "@/lib/events";
import { fetchPullRequestDiff, githubClient } from "@/lib/github/client";
import { postGitHubReviewComments } from "@/lib/github/review-comments";
import { analyzeDiffWithLLM } from "@/lib/llm/analyzer";
import { consumeReview } from "@/lib/billing";
import type { ReviewJobPayload } from "@/lib/jobs/queue";

export async function processReviewJob(payload: ReviewJobPayload) {
  const repo = await prisma.repository.findUnique({ where: { id: payload.repositoryId } });
  if (!repo) throw new Error("Repository not found");

  const installation = await prisma.installation.findFirst({
    where: { workspaceId: payload.workspaceId },
    orderBy: { updatedAt: "desc" }
  });

  if (!installation?.accessToken) {
    throw new Error("Missing GitHub installation token");
  }

  const octokit = githubClient(installation.accessToken);
  const pr = await octokit.pulls.get({
    owner: payload.owner,
    repo: payload.repo,
    pull_number: payload.pullNumber
  });

  const review = await prisma.pullRequestReview.create({
    data: {
      workspaceId: payload.workspaceId,
      repositoryId: payload.repositoryId,
      githubPrNumber: payload.pullNumber,
      githubCommitSha: pr.data.head.sha,
      title: pr.data.title,
      status: "RUNNING",
      startedAt: new Date()
    }
  });

  emitRealtimeEvent("review:running", { reviewId: review.id, pullNumber: payload.pullNumber });

  try {
    const diffFiles = await fetchPullRequestDiff({
      token: installation.accessToken,
      owner: payload.owner,
      repo: payload.repo,
      pullNumber: payload.pullNumber
    });

    const findings = await analyzeDiffWithLLM(diffFiles);

    if (findings.length > 0) {
      await prisma.reviewFinding.createMany({
        data: findings.map((f) => ({
          reviewId: review.id,
          type: f.type,
          severity: f.severity,
          filePath: f.filePath,
          lineNumber: f.lineNumber,
          title: f.title,
          explanation: f.explanation,
          suggestedFix: f.suggestedFix
        }))
      });

      await postGitHubReviewComments({
        token: installation.accessToken,
        owner: payload.owner,
        repo: payload.repo,
        pullNumber: payload.pullNumber,
        commitId: pr.data.head.sha,
        comments: findings.map((f) => ({
          path: f.filePath,
          line: f.lineNumber,
          body: `**${f.type} (${f.severity})**\n\n${f.explanation}${f.suggestedFix ? `\n\nSuggested fix:\n\n\`\`\`diff\n${f.suggestedFix}\n\`\`\`` : ""}`
        }))
      });
    }

    await consumeReview(payload.workspaceId);

    await prisma.pullRequestReview.update({
      where: { id: review.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date()
      }
    });

    emitRealtimeEvent("review:completed", { reviewId: review.id, findingsCount: findings.length });
  } catch (error) {
    await prisma.pullRequestReview.update({
      where: { id: review.id },
      data: {
        status: "FAILED",
        completedAt: new Date(),
        failureReason: error instanceof Error ? error.message : "Unknown error"
      }
    });

    emitRealtimeEvent("review:failed", { reviewId: review.id });
    throw error;
  }
}
