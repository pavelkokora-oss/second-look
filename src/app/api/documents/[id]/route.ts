import { readFile, rm } from "node:fs/promises";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** Serves a document to its owner, or to a doctor (logged in the audit log). */
export async function GET(_req: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const doc = await db.query.documents.findFirst({ where: eq(schema.documents.id, id) });
  if (!doc) return new Response("Not found", { status: 404 });
  if (doc.userId !== user.id) {
    if (user.role !== "doctor") return new Response("Not found", { status: 404 });
    const review = await db.query.doctorReviews.findFirst({
      where: eq(schema.doctorReviews.caseId, doc.caseId),
    });
    if (!review) return new Response("Not found", { status: 404 });
    await db.insert(schema.auditLog).values({
      id: crypto.randomUUID(),
      actorId: user.id,
      action: `view_document:${doc.id}`,
      caseId: doc.caseId,
    });
  }
  const data = await readFile(doc.storagePath);
  return new Response(data, {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(doc.fileName)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

/** Deletes one of the user's own documents (file and record). */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const doc = await db.query.documents.findFirst({
    where: and(eq(schema.documents.id, id), eq(schema.documents.userId, user.id)),
  });
  if (!doc) return new Response("Not found", { status: 404 });
  await rm(doc.storagePath, { force: true });
  await db.delete(schema.documents).where(eq(schema.documents.id, id));
  return Response.json({ deleted: true });
}
