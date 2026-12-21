import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/**
 * Moves a guest's case to the account they just created or signed in to.
 * If that account already has a case, the guest's chats, documents and
 * review requests are merged into it.
 */
export async function moveGuestData(guestId: string, userId: string) {
  const guestCase = await db.query.cases.findFirst({ where: eq(schema.cases.userId, guestId) });
  if (!guestCase) return;
  const existing = await db.query.cases.findFirst({ where: eq(schema.cases.userId, userId) });

  await db.update(schema.documents).set({ userId }).where(eq(schema.documents.userId, guestId));

  if (!existing) {
    await db.update(schema.cases).set({ userId }).where(eq(schema.cases.id, guestCase.id));
    return;
  }
  const to = { caseId: existing.id };
  await db.update(schema.conversations).set(to).where(eq(schema.conversations.caseId, guestCase.id));
  await db.update(schema.messages).set(to).where(eq(schema.messages.caseId, guestCase.id));
  await db.update(schema.documents).set(to).where(eq(schema.documents.caseId, guestCase.id));
  await db.update(schema.doctorReviews).set(to).where(eq(schema.doctorReviews.caseId, guestCase.id));
  // The guest's empty case is removed with the guest user (cascade).
}
