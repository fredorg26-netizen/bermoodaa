import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { publicChatMessages, supportMessages, users } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";
import { convoId } from "@/lib/support";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const { id: raw } = await ctx.params;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "شناسه نامعتبر است" }, { status: 400 });
  }
  const [u] = await db.select({ id: users.id, username: users.username }).from(users).where(eq(users.id, id)).limit(1);
  if (!u) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });

  // Clean related data
  await db.delete(supportMessages).where(eq(supportMessages.conversationId, convoId(id)));
  await db.delete(publicChatMessages).where(eq(publicChatMessages.userId, id));
  await db.delete(users).where(eq(users.id, id));

  return NextResponse.json({ ok: true, deleted: u.username });
}
