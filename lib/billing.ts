import { prisma } from "@/lib/db";
import { monthKey } from "@/lib/utils";

export async function canConsumeReview(workspaceId: string) {
  const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
  if (!workspace) {
    return { allowed: false, reason: "Workspace not found" as const };
  }

  if (workspace.plan === "PRO") {
    return { allowed: true as const };
  }

  const usage = await prisma.usageEvent.findUnique({
    where: {
      workspaceId_month: {
        workspaceId,
        month: monthKey()
      }
    }
  });

  const consumed = usage?.reviewsConsumed ?? 0;
  return consumed < workspace.monthlyReviewLimit
    ? { allowed: true as const }
    : { allowed: false as const, reason: "Monthly review limit reached" as const };
}

export async function consumeReview(workspaceId: string) {
  await prisma.usageEvent.upsert({
    where: {
      workspaceId_month: {
        workspaceId,
        month: monthKey()
      }
    },
    create: {
      workspaceId,
      month: monthKey(),
      reviewsConsumed: 1
    },
    update: {
      reviewsConsumed: {
        increment: 1
      }
    }
  });
}
