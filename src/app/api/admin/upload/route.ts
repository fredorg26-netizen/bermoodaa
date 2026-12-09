import { NextResponse } from "next/server";
import { db } from "@/db";
import { media } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";

const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_FILE = 15 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];

// Downloadable files are accepted by extension only; the stored MIME type is derived from it
// (never taken from the client) and they are always served as attachments.
const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
  apk: "application/vnd.android.package-archive",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  csv: "text/csv",
  mp4: "video/mp4",
  mp3: "audio/mpeg",
};

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "فایلی ارسال نشد" }, { status: 400 });

  let mime = file.type;
  if (form?.get("kind") === "file") {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    mime = FILE_TYPES[ext] ?? "";
    if (!mime) return NextResponse.json({ error: "این نوع فایل مجاز نیست (PDF، ZIP، APK، Word، Excel، PowerPoint، TXT، MP4 و ...)" }, { status: 400 });
    if (file.size > MAX_FILE) return NextResponse.json({ error: "حداکثر حجم ۱۵ مگابایت" }, { status: 400 });
  } else {
    if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "فقط تصویر مجاز است" }, { status: 400 });
    if (file.size > MAX_IMAGE) return NextResponse.json({ error: "حداکثر حجم ۵ مگابایت" }, { status: 400 });
  }
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const [row] = await db.insert(media).values({ name: file.name.slice(0, 120), mime, data }).returning({ id: media.id });
  return NextResponse.json({ url: `/api/media/${row.id}` });
}
