import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { workspaceSlug } = (await request.json()) as { workspaceSlug: string };

  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      workspace: { slug: workspaceSlug }
    },
    include: { workspace: true }
  });

  if (!membership) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  let customerId = membership.workspace.billingCustomerId;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: session.user.email ?? undefined,
      name: membership.workspace.name,
      metadata: {
        workspaceId: membership.workspace.id
      }
    });

    customerId = customer.id;
    await prisma.workspace.update({
      where: { id: membership.workspace.id },
      data: { billingCustomerId: customerId }
    });
  }

  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [
      {
        price: process.env.STRIPE_PRICE_PRO_MONTHLY,
        quantity: 1
      }
    ],
    success_url: `${process.env.APP_BASE_URL}/dashboard?upgrade=success`,
    cancel_url: `${process.env.APP_BASE_URL}/dashboard?upgrade=cancelled`
  });

  return NextResponse.json({ url: checkout.url });
}
