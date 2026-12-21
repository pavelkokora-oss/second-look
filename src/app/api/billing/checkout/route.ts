import { getCurrentUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

const PRICES = {
  monthly: process.env.STRIPE_PRICE_ID_PLUS,
  annual: process.env.STRIPE_PRICE_ID_PLUS_ANNUAL,
};

/** Starts a Stripe Checkout session for Plus. Answers JSON: { url } or { error }. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  // Guests create an account first, so the subscription belongs to a real email.
  if (!user || user.isAnonymous) return Response.json({ url: "/sign-up" });
  const body = await request.json().catch(() => ({}));
  const plan = body?.plan === "annual" ? "annual" : "monthly";
  const price = PRICES[plan];
  if (!stripe || !price) {
    return Response.json(
      { error: "Payments aren't switched on yet in this version of Second Look." },
      { status: 503 },
    );
  }
  const origin = new URL(request.url).origin;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    client_reference_id: user.id,
    customer_email: user.email,
    success_url: `${origin}/app?upgraded=1`,
    cancel_url: `${origin}/app`,
  });
  return Response.json({ url: session.url });
}
