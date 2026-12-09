import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages, users } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";
import { publicColumns, userIdFromConvo } from "@/lib/support";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const { id } = await ctx.params;
  const rows = await db.select(publicColumns).from(supportMessages).where(eq(supportMessages.conversationId, id)).orderBy(asc(supportMessages.id));
  await db.update(supportMessages).set({ read: true }).where(and(eq(supportMessages.conversationId, id), eq(supportMessages.sender, "user")));
  const uid = userIdFromConvo(id);
  let blocked = false;
  if (uid) {
    const [u] = await db.select({ supportBlocked: users.supportBlocked }).from(users).where(eq(users.id, uid)).limit(1);
    blocked = Boolean(u?.supportBlocked);
  }
  return NextResponse.json({ messages: rows, blocked });
}

export async function PATCH(req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const { id } = await ctx.params;
  const uid = userIdFromConvo(id);
  if (!uid) return NextResponse.json({ error: "فقط کاربران ثبت‌نام‌شده قابل مسدود شدن هستند" }, { status: 400 });
  const body = (await req.json().catch(() => ({}))) as { blocked?: boolean };
  if (typeof body.blocked !== "boolean") {
    return NextResponse.json({ error: "وضعیت مسدودیت نامعتبر است" }, { status: 400 });
  }
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.id, uid)).limit(1);
  if (!u) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
  await db.update(users).set({ supportBlocked: body.blocked }).where(eq(users.id, uid));
  return NextResponse.json({ ok: true, blocked: body.blocked });
}
