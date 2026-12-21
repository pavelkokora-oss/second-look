"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** A doctor's reply goes into the patient's chat and closes the open reviews. */
export async function replyToCase(caseId: string, formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "doctor") throw new Error("Not allowed");
  const text = String(formData.get("reply") ?? "").trim();
  if (!text) return;

  // The reply goes into the conversation the question came from (latest open request first).
  const review = await db.query.doctorReviews.findFirst({
    where: and(eq(schema.doctorReviews.caseId, caseId), eq(schema.doctorReviews.status, "open")),
    orderBy: desc(schema.doctorReviews.createdAt),
  });
  const latest = await db.query.conversations.findFirst({
    where: eq(schema.conversations.caseId, caseId),
    orderBy: desc(schema.conversations.updatedAt),
  });
  const conversationId = review?.conversationId ?? latest?.id ?? null;
  if (conversationId) {
    await db
      .update(schema.conversations)
      .set({ updatedAt: new Date() })
      .where(eq(schema.conversations.id, conversationId));
  }
  await db.insert(schema.messages).values({
    id: crypto.randomUUID(),
    caseId,
    conversationId,
    role: "doctor",
    content: text,
    authorName: user.name,
  });
  await db
    .update(schema.doctorReviews)
    .set({ status: "answered", doctorId: user.id, answeredAt: new Date() })
    .where(and(eq(schema.doctorReviews.caseId, caseId), eq(schema.doctorReviews.status, "open")));
  await db.insert(schema.auditLog).values({
    id: crypto.randomUUID(),
    actorId: user.id,
    action: "reply",
    caseId,
  });
  revalidatePath(`/doctor/case/${caseId}`);
  revalidatePath("/doctor");
}
