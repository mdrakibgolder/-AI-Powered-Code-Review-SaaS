import { prisma } from "@/lib/db";

async function main() {
  const workspace = await prisma.workspace.upsert({
    where: { slug: "demo" },
    create: {
      slug: "demo",
      name: "Demo Workspace",
      plan: "FREE",
      monthlyReviewLimit: 10
    },
    update: {}
  });

  await prisma.repository.upsert({
    where: { fullName: "acme/auth-service" },
    create: {
      workspaceId: workspace.id,
      githubRepoId: BigInt(1001),
      owner: "acme",
      name: "auth-service",
      fullName: "acme/auth-service"
    },
    update: {}
  });

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
