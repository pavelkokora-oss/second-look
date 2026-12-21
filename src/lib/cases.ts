import { and, asc, count, desc, eq, gte } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export type Biomarker = { name: string; result: string; source?: string };
export type CaseProfile = {
  diagnosis?: string;
  stage?: string;
  biomarkers?: Biomarker[];
  treatments?: string[];
  key_findings?: string[];
  open_questions?: string[];
};

export async function getOrCreateCase(userId: string) {
  const existing = await db.query.cases.findFirst({ where: eq(schema.cases.userId, userId) });
  if (existing) return existing;
  const row = { id: crypto.randomUUID(), userId };
  await db.insert(schema.cases).values(row);
  return (await db.query.cases.findFirst({ where: eq(schema.cases.id, row.id) }))!;
}

export function parseProfile(raw: string): CaseProfile {
  try {
    return JSON.parse(raw) as CaseProfile;
  } catch {
    return {};
  }
}

/** Merges new facts into the profile; list fields are de-duplicated, not replaced. */
export async function mergeProfile(caseId: string, patch: CaseProfile) {
  const row = await db.query.cases.findFirst({ where: eq(schema.cases.id, caseId) });
  if (!row) throw new Error("case not found");
  const cur = parseProfile(row.profile);
  const uniq = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])];
  const markers = new Map((cur.biomarkers ?? []).map((m) => [m.name.toLowerCase(), m]));
  for (const m of patch.biomarkers ?? []) markers.set(m.name.toLowerCase(), m);
  const next: CaseProfile = {
    diagnosis: patch.diagnosis ?? cur.diagnosis,
    stage: patch.stage ?? cur.stage,
    biomarkers: [...markers.values()],
    treatments: uniq(cur.treatments, patch.treatments),
    key_findings: uniq(cur.key_findings, patch.key_findings),
    open_questions: uniq(cur.open_questions, patch.open_questions),
  };
  await db
    .update(schema.cases)
    .set({ profile: JSON.stringify(next), updatedAt: new Date() })
    .where(eq(schema.cases.id, caseId));
  return next;
}

/** Messages of one conversation, or of the whole case when no conversation is given. */
export async function listMessages(caseId: string, conversationId?: string) {
  return db.query.messages.findMany({
    where: conversationId
      ? and(eq(schema.messages.caseId, caseId), eq(schema.messages.conversationId, conversationId))
      : eq(schema.messages.caseId, caseId),
    orderBy: asc(schema.messages.createdAt),
  });
}

export async function listConversations(caseId: string) {
  return db.query.conversations.findMany({
    where: eq(schema.conversations.caseId, caseId),
    orderBy: desc(schema.conversations.updatedAt),
  });
}

export async function getConversation(caseId: string, id: string) {
  return db.query.conversations.findFirst({
    where: and(eq(schema.conversations.id, id), eq(schema.conversations.caseId, caseId)),
  });
}

export async function createConversation(caseId: string, firstMessage: string) {
  const clean = firstMessage.replace(/\s+/g, " ").trim();
  const title = clean ? (clean.length > 60 ? clean.slice(0, 57) + "…" : clean) : "Documents review";
  const id = crypto.randomUUID();
  await db.insert(schema.conversations).values({ id, caseId, title });
  return id;
}

/** Free plan: this many messages per calendar month (guests included). */
export const FREE_MESSAGES_PER_MONTH = 10;

export async function messagesThisMonth(caseId: string) {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  const [row] = await db
    .select({ n: count() })
    .from(schema.messages)
    .where(
      and(
        eq(schema.messages.caseId, caseId),
        eq(schema.messages.role, "user"),
        gte(schema.messages.createdAt, start),
      ),
    );
  return row?.n ?? 0;
}

export async function listDocuments(caseId: string) {
  return db.query.documents.findMany({
    where: eq(schema.documents.caseId, caseId),
    orderBy: asc(schema.documents.createdAt),
  });
}

export async function getOwnDocument(userId: string, id: string) {
  return db.query.documents.findFirst({
    where: and(eq(schema.documents.id, id), eq(schema.documents.userId, userId)),
  });
}
