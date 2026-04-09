import Stripe from "stripe";

export function getStripe() {
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey) {
    throw new Error("STRIPE_SECRET_KEY is missing");
  }

  return new Stripe(apiKey, {
    apiVersion: "2025-08-27.basil"
  });
}
