import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";
import { convoId } from "@/lib/support";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

function own(id: number, userId: number) {
  return and(eq(supportMessages.id, id), eq(supportMessages.conversationId, convoId(userId)), eq(supportMessages.sender, "user"));
}

export async function PATCH(req: Request, ctx: Ctx) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "پیام پیدا نشد." }, { status: 404 });
  const body = await req.json().catch(() => ({})) as { message?: string };
  const message = String(body.message ?? "").trim().slice(0, 3000);
  const [row] = await db.select({ mime: supportMessages.imageMime }).from(supportMessages).where(own(id, user.id)).limit(1);
  if (!row) return NextResponse.json({ error: "فقط پیام‌های خودتان قابل ویرایش هستند." }, { status: 404 });
  if (!message && !row.mime) return NextResponse.json({ error: "متن پیام خالی است." }, { status: 400 });
  await db.update(supportMessages).set({ body: message }).where(own(id, user.id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "پیام پیدا نشد." }, { status: 404 });
  const result = await db.delete(supportMessages).where(own(id, user.id)).returning({ id: supportMessages.id });
  if (!result.length) return NextResponse.json({ error: "فقط پیام‌های خودتان قابل حذف هستند." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
