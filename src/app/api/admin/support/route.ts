import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages, users } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";
import { parseImage, publicColumns, userIdFromConvo } from "@/lib/support";

export const dynamic = "force-dynamic";

type Conv = { conversationId: string; userId: number | null; name: string; messengerId: string; lastMessage: string; createdAt: Date; unread: number };

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const [rows, userRows] = await Promise.all([
    db.select(publicColumns).from(supportMessages).orderBy(desc(supportMessages.createdAt), desc(supportMessages.id)),
    db.select({ id: users.id, username: users.username, messengerId: users.messengerId }).from(users),
  ]);
  const byId = new Map(userRows.map((u) => [u.id, u]));
  const conversations = new Map<string, Conv>();
  for (const row of rows) {
    const uid = userIdFromConvo(row.conversationId);
    const u = uid ? byId.get(uid) : undefined;
    let c = conversations.get(row.conversationId);
    if (!c) {
      c = { conversationId: row.conversationId, userId: u?.id ?? null, name: u?.username ?? "کاربر سایت", messengerId: u?.messengerId ?? "", lastMessage: row.body || (row.hasImage ? "📷 تصویر" : ""), createdAt: row.createdAt, unread: 0 };
      conversations.set(row.conversationId, c);
    }
    if (!u && row.sender === "user" && c.name === "کاربر سایت") c.name = row.name;
    if (row.sender === "user" && !row.read) c.unread += 1;
  }
  return NextResponse.json({ conversations: [...conversations.values()] });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const body = await req.json().catch(() => ({})) as { conversationId?: string; message?: string; image?: string };
  const id = String(body.conversationId ?? "").slice(0, 80);
  const message = String(body.message ?? "").trim().slice(0, 3000);
  let imageMime = "", imageData = "";
  if (body.image) {
    const img = parseImage(body.image);
    if (!img.ok) return NextResponse.json({ error: img.error }, { status: 400 });
    imageMime = img.mime; imageData = img.data;
  }
  if (!id || (!message && !imageMime)) return NextResponse.json({ error: "اطلاعات پیام ناقص است" }, { status: 400 });
  const uid = userIdFromConvo(id);
  if (uid) {
    const [u] = await db.select({ id: users.id }).from(users).where(eq(users.id, uid)).limit(1);
    if (!u) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
  } else {
    const [exists] = await db.select({ id: supportMessages.id }).from(supportMessages).where(eq(supportMessages.conversationId, id)).limit(1);
    if (!exists) return NextResponse.json({ error: "گفت‌وگو پیدا نشد" }, { status: 404 });
  }
  await db.insert(supportMessages).values({ conversationId: id, sender: "admin", name: "پشتیبانی", body: message, imageMime, imageData });
  return NextResponse.json({ ok: true });
}
