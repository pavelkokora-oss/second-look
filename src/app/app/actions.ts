"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getConversation, getOrCreateCase } from "@/lib/cases";

/** Patient asks for a human specialist directly, without going through the assistant. */
export async function requestDoctorReview(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in first");
  const question = String(formData.get("question") ?? "").trim().slice(0, 4000);
  if (question.length < 5) return;
  const c = await getOrCreateCase(user.id);
  const convId = String(formData.get("conversationId") ?? "");
  const conv = convId ? await getConversation(c.id, convId) : undefined;
  await db.insert(schema.doctorReviews).values({
    id: crypto.randomUUID(),
    caseId: c.id,
    conversationId: conv?.id ?? null,
    question,
    urgency: "routine",
  });
  revalidatePath("/app", "layout");
}

/** Email preferences on the Connections page. */
export async function saveSettings(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.isAnonymous) throw new Error("Create an account first");
  const values = {
    emailUpdates: formData.get("emailUpdates") === "on",
    productNews: formData.get("productNews") === "on",
  };
  await db
    .insert(schema.userSettings)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: schema.userSettings.userId, set: values });
  revalidatePath("/app/connections");
}

/** Deletes one conversation (its messages go with it). */
export async function deleteConversation(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in first");
  const c = await getOrCreateCase(user.id);
  const conv = await getConversation(c.id, String(formData.get("id") ?? ""));
  if (conv) await db.delete(schema.conversations).where(eq(schema.conversations.id, conv.id));
  revalidatePath("/app", "layout");
}
