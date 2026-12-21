import { rm } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** Deletes the account, case, messages, documents and uploaded files. */
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const docs = await db.query.documents.findMany({ where: eq(schema.documents.userId, user.id) });
  await Promise.all(docs.map((d) => rm(d.storagePath, { force: true })));
  // Foreign keys cascade from user to sessions, accounts, cases, documents and messages.
  await db.delete(schema.user).where(eq(schema.user.id, user.id));
  return Response.json({ deleted: true });
}
