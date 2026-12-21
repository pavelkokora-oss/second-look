import Stripe from "stripe";

/** Null until STRIPE_SECRET_KEY is set: billing is optional in local development. */
export const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
