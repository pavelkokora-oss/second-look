import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { stripe } from "@/lib/stripe";

/** Stripe calls this after payment; the signature check proves the call is from Stripe. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!stripe || !secret || !signature) return new Response("Not configured", { status: 400 });

  let event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const userId = event.data.object.client_reference_id;
    if (userId) await db.update(schema.user).set({ plan: "plus" }).where(eq(schema.user.id, userId));
  }
  // TODO before launch: handle customer.subscription.deleted (store the Stripe customer id on the user).
  return Response.json({ received: true });
}
