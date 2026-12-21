import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

const now = () => new Date();

// ---------- Better Auth tables (names and fields follow Better Auth's core schema) ----------

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  // App fields, declared to Better Auth as additionalFields in src/lib/auth.ts
  role: text("role").notNull().default("patient"), // "patient" | "doctor"
  plan: text("plan").notNull().default("free"), // "free" | "plus"
  // Set by Better Auth's anonymous plugin: a guest who has not created an account yet.
  isAnonymous: integer("is_anonymous", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(now),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(now),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(now),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(now),
});

// ---------- App tables ----------

/** One patient case: the long-lived memory the agent reads and updates. */
export const cases = sqliteTable(
  "cases",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("My case"),
    /** JSON: CaseProfile (diagnosis, stage, biomarkers, treatments, open questions). */
    profile: text("profile").notNull().default("{}"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (t) => [index("cases_user_idx").on(t.userId)],
);

export const documents = sqliteTable(
  "documents",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    size: integer("size").notNull(),
    storagePath: text("storage_path").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (t) => [index("documents_case_idx").on(t.caseId)],
);

/** A chat thread. Several per case; all share the case memory. */
export const conversations = sqliteTable(
  "conversations",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("New conversation"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (t) => [index("conversations_case_idx").on(t.caseId)],
);

export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    conversationId: text("conversation_id").references(() => conversations.id, { onDelete: "cascade" }),
    /** "user" | "assistant" | "doctor" */
    role: text("role").notNull(),
    content: text("content").notNull(),
    /** JSON array of document ids attached to a user message. */
    documentIds: text("document_ids").notNull().default("[]"),
    authorName: text("author_name"),
    /** JSON: assistant work log shown above the reply, e.g. ["Recalling your case"]. */
    steps: text("steps").notNull().default("[]"),
    /** Seconds the assistant worked on this reply. */
    seconds: integer("seconds"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (t) => [index("messages_case_idx").on(t.caseId), index("messages_conv_idx").on(t.conversationId)],
);

export const doctorReviews = sqliteTable(
  "doctor_reviews",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    /** The chat the doctor's reply goes to. */
    conversationId: text("conversation_id").references(() => conversations.id, { onDelete: "set null" }),
    question: text("question").notNull(),
    urgency: text("urgency").notNull().default("routine"), // "routine" | "soon" | "urgent"
    status: text("status").notNull().default("open"), // "open" | "answered"
    doctorId: text("doctor_id").references(() => user.id),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
    answeredAt: integer("answered_at", { mode: "timestamp" }),
  },
  (t) => [index("reviews_status_idx").on(t.status)],
);

/** Every time someone opens a case that is not their own (doctors), we log it. */
export const auditLog = sqliteTable("audit_log", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").notNull(),
  action: text("action").notNull(),
  caseId: text("case_id"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
});

/** Notification preferences (the Connections page). */
export const userSettings = sqliteTable("user_settings", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  emailUpdates: integer("email_updates", { mode: "boolean" }).notNull().default(true),
  productNews: integer("product_news", { mode: "boolean" }).notNull().default(false),
});
