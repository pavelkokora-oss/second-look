import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { FREE_MESSAGES_PER_MONTH, getOrCreateCase, messagesThisMonth } from "@/lib/cases";
import { hasApiKey } from "@/lib/agent/run";

/** Everything a chat page needs besides its messages. */
export async function chatContext() {
  const user = await getCurrentUser();
  if (!user) return null;
  const c = await getOrCreateCase(user.id);
  const used = await messagesThisMonth(c.id);
  const remaining = user.plan === "plus" ? null : Math.max(0, FREE_MESSAGES_PER_MONTH - used);
  return { user, case: c, remaining, demo: !hasApiKey(), guest: Boolean(user.isAnonymous) };
}

export async function hasOpenReview(caseId: string, conversationId: string) {
  const r = await db.query.doctorReviews.findFirst({
    where: and(
      eq(schema.doctorReviews.caseId, caseId),
      eq(schema.doctorReviews.conversationId, conversationId),
      eq(schema.doctorReviews.status, "open"),
    ),
  });
  return Boolean(r);
}
