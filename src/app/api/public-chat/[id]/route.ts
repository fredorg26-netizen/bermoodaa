import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { publicChatMessages } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: idRaw } = await ctx.params;
  const id = Number(idRaw);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "not found" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { message?: string };
  const message = String(body.message ?? "").trim().slice(0, 2000);
  if (!message) return NextResponse.json({ error: "متن پیام خالی است" }, { status: 400 });

  const updated = await db
    .update(publicChatMessages)
    .set({ body: message, updatedAt: new Date() })
    .where(and(eq(publicChatMessages.id, id), eq(publicChatMessages.userId, user.id)))
    .returning({ id: publicChatMessages.id });

  if (!updated.length) return NextResponse.json({ error: "پیام یافت نشد یا متعلق به شما نیست" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: idRaw } = await ctx.params;
  const id = Number(idRaw);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "not found" }, { status: 404 });

  const deleted = await db
    .delete(publicChatMessages)
    .where(and(eq(publicChatMessages.id, id), eq(publicChatMessages.userId, user.id)))
    .returning({ id: publicChatMessages.id });

  if (!deleted.length) return NextResponse.json({ error: "پیام یافت نشد یا متعلق به شما نیست" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
