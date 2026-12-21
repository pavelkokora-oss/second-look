import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins";
import { moveGuestData } from "@/lib/guest";
import { headers } from "next/headers";
import { db, schema } from "@/lib/db";

const doctorEmails = (process.env.DOCTOR_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "patient", input: false },
      plan: { type: "string", defaultValue: "free", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (u) => ({
          data: { ...u, role: doctorEmails.includes(u.email.toLowerCase()) ? "doctor" : "patient" },
        }),
      },
    },
  },
  plugins: [
    // Guests get a real session without an account; when they sign up or sign in,
    // their case moves to that account and the guest user is deleted.
    anonymous({
      onLinkAccount: ({ anonymousUser, newUser }) => moveGuestData(anonymousUser.user.id, newUser.user.id),
    }),
    nextCookies(), // must stay last
  ],
});

export type SessionUser = typeof auth.$Infer.Session.user;

/** Current user in a Server Component, Route Handler or Server Action, or null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
