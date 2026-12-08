import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const rows = await db.select().from(supportMessages).orderBy(desc(supportMessages.createdAt), desc(supportMessages.id));
  const conversations = new Map<string, { conversationId: string; name: string; lastMessage: string; createdAt: Date; unread: number }>();
  for (const row of rows) {
    const current = conversations.get(row.conversationId);
    if (!current) conversations.set(row.conversationId, {
      conversationId: row.conversationId, name: row.name, lastMessage: row.body, createdAt: row.createdAt, unread: row.sender === "user" && !row.read ? 1 : 0,
    });
    else if (row.sender === "user" && !row.read) current.unread += 1;
  }
  return NextResponse.json({ conversations: [...conversations.values()] });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const body = await req.json().catch(() => ({})) as { conversationId?: string; message?: string };
  const id = String(body.conversationId ?? "").slice(0, 80);
  const message = String(body.message ?? "").trim().slice(0, 3000);
  if (!id || !message) return NextResponse.json({ error: "اطلاعات پیام ناقص است" }, { status: 400 });
  await db.insert(supportMessages).values({ conversationId: id, sender: "admin", name: "پشتیبانی", body: message });
  return NextResponse.json({ ok: true });
}
