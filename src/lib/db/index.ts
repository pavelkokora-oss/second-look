import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema";

// Local dev: a SQLite file in ./data. Production: point DATABASE_URL at Turso
// (libsql://...) with DATABASE_AUTH_TOKEN, or swap this file for Postgres.
const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/app.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
export { schema };
