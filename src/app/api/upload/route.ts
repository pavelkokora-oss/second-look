import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { db, schema } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getOrCreateCase } from "@/lib/cases";

const ALLOWED = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);
const MAX_BYTES = 20 * 1024 * 1024;
const UPLOAD_ROOT = path.join(process.cwd(), "data", "uploads");

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  if (!ALLOWED.has(file.type)) {
    return Response.json({ error: "Upload a PDF, PNG, JPG or WebP file" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return Response.json({ error: "File is larger than 20 MB" }, { status: 400 });

  const c = await getOrCreateCase(user.id);
  const id = crypto.randomUUID();
  const dir = path.join(UPLOAD_ROOT, user.id);
  await mkdir(dir, { recursive: true });
  // The stored name is our own id: the user's file name never touches the file system.
  const storagePath = path.join(dir, id);
  await writeFile(storagePath, Buffer.from(await file.arrayBuffer()));

  await db.insert(schema.documents).values({
    id,
    caseId: c.id,
    userId: user.id,
    fileName: file.name.slice(0, 200),
    mimeType: file.type,
    size: file.size,
    storagePath,
  });
  return Response.json({ id, fileName: file.name, mimeType: file.type });
}
