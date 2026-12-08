import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };
function cookieName(userId: number) { return `bermooda_support_id_${userId}`; }
function ownedConversation(req: Request, userId: number) {
  const name = cookieName(userId);
  return req.headers.get("cookie")?.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="))?.slice(name.length + 1) || "";
}
export async function PATCH(req: Request, ctx: Ctx) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const { id } = await ctx.params;
  const conversationId = ownedConversation(req, user.id);
  if (!conversationId) return NextResponse.json({ error: "گفت‌وگو پیدا نشد." }, { status: 404 });
  const body = await req.json().catch(() => ({})) as { message?: string };
  const message = String(body.message ?? "").trim().slice(0, 3000);
  if (!message) return NextResponse.json({ error: "متن پیام خالی است." }, { status: 400 });
  const result = await db.update(supportMessages).set({ body: message }).where(and(eq(supportMessages.id, Number(id)), eq(supportMessages.conversationId, conversationId), eq(supportMessages.sender, "user"))).returning({ id: supportMessages.id });
  if (!result.length) return NextResponse.json({ error: "فقط پیام‌های خودتان قابل ویرایش هستند." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request, ctx: Ctx) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const { id } = await ctx.params;
  const conversationId = ownedConversation(req, user.id);
  if (!conversationId) return NextResponse.json({ error: "گفت‌وگو پیدا نشد." }, { status: 404 });
  const result = await db.delete(supportMessages).where(and(eq(supportMessages.id, Number(id)), eq(supportMessages.conversationId, conversationId), eq(supportMessages.sender, "user"))).returning({ id: supportMessages.id });
  if (!result.length) return NextResponse.json({ error: "فقط پیام‌های خودتان قابل حذف هستند." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
