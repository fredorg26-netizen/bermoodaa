import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string; messageId: string }> };
export async function PATCH(req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const { id, messageId } = await ctx.params;
  const body = await req.json().catch(() => ({})) as { message?: string };
  const message = String(body.message ?? "").trim().slice(0, 3000);
  const [row] = await db.select({ mime: supportMessages.imageMime }).from(supportMessages).where(and(eq(supportMessages.id, Number(messageId)), eq(supportMessages.conversationId, id))).limit(1);
  if (!row) return NextResponse.json({ error: "پیام پیدا نشد." }, { status: 404 });
  if (!message && !row.mime) return NextResponse.json({ error: "متن پیام خالی است." }, { status: 400 });
  const result = await db.update(supportMessages).set({ body: message }).where(and(eq(supportMessages.id, Number(messageId)), eq(supportMessages.conversationId, id))).returning({ id: supportMessages.id });
  if (!result.length) return NextResponse.json({ error: "پیام پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
export async function DELETE(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const { id, messageId } = await ctx.params;
  const result = await db.delete(supportMessages).where(and(eq(supportMessages.id, Number(messageId)), eq(supportMessages.conversationId, id))).returning({ id: supportMessages.id });
  if (!result.length) return NextResponse.json({ error: "پیام پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
