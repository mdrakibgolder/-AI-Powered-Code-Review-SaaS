import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    workspaceSlug: string;
    githubRepoId: number;
    owner: string;
    name: string;
    fullName: string;
    installationId: number;
    installationToken?: string;
  };

  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      workspace: { slug: body.workspaceSlug }
    },
    include: {
      workspace: true
    }
  });

  if (!membership) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const installation = await prisma.installation.upsert({
    where: {
      githubInstallationId: BigInt(body.installationId)
    },
    create: {
      githubInstallationId: BigInt(body.installationId),
      workspaceId: membership.workspace.id,
      userId: session.user.id,
      accessToken: body.installationToken
    },
    update: {
      workspaceId: membership.workspace.id,
      userId: session.user.id,
      accessToken: body.installationToken
    }
  });

  const repository = await prisma.repository.upsert({
    where: {
      githubRepoId: BigInt(body.githubRepoId)
    },
    create: {
      workspaceId: membership.workspace.id,
      githubRepoId: BigInt(body.githubRepoId),
      owner: body.owner,
      name: body.name,
      fullName: body.fullName
    },
    update: {
      workspaceId: membership.workspace.id,
      owner: body.owner,
      name: body.name,
      fullName: body.fullName,
      isActive: true
    }
  });

  return NextResponse.json({ ok: true, installationId: installation.id, repositoryId: repository.id });
}
