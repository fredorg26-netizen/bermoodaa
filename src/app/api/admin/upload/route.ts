import { NextResponse } from "next/server";
import { db } from "@/db";
import { media } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";

const MAX = 5 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "فایلی ارسال نشد" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "فقط تصویر مجاز است" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "حداکثر حجم ۵ مگابایت" }, { status: 400 });
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const [row] = await db.insert(media).values({ name: file.name.slice(0, 120), mime: file.type, data }).returning({ id: media.id });
  return NextResponse.json({ url: `/api/media/${row.id}` });
}
