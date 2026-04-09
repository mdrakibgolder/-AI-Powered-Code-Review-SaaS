import { NextRequest, NextResponse } from "next/server";
import { subDays } from "date-fns";
import { prisma } from "@/lib/db";
import { monthKey } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("workspaceSlug");

  if (!slug) {
    return NextResponse.json({ error: "workspaceSlug query param is required" }, { status: 400 });
  }

  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const [recentReviews, openFindings, usage] = await Promise.all([
    prisma.pullRequestReview.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        repository: {
          select: {
            fullName: true
          }
        },
        findings: {
          select: {
            id: true,
            severity: true,
            type: true,
            title: true,
            filePath: true,
            lineNumber: true
          }
        }
      }
    }),
    prisma.reviewFinding.count({
      where: {
        review: {
          workspaceId: workspace.id,
          createdAt: {
            gte: subDays(new Date(), 30)
          }
        }
      }
    }),
    prisma.usageEvent.findUnique({
      where: {
        workspaceId_month: {
          workspaceId: workspace.id,
          month: monthKey()
        }
      }
    })
  ]);

  return NextResponse.json({
    workspace: {
      id: workspace.id,
      slug: workspace.slug,
      name: workspace.name,
      plan: workspace.plan,
      monthlyReviewLimit: workspace.monthlyReviewLimit,
      reviewsConsumed: usage?.reviewsConsumed ?? 0
    },
    metrics: {
      reviewsLast30d: recentReviews.length,
      openFindingsLast30d: openFindings,
      criticalFindings: recentReviews.flatMap((r) => r.findings).filter((f) => f.severity === "CRITICAL").length
    },
    reviews: recentReviews
  });
}
