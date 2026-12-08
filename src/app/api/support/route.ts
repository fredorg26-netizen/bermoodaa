import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";

export const dynamic = "force-dynamic";
function cookieName(userId: number) { return `bermooda_support_id_${userId}`; }
function conversation(req: Request, userId: number) {
  const name = cookieName(userId);
  return req.headers.get("cookie")?.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="))?.slice(name.length + 1) || randomUUID();
}
function attachConversationCookie(res: NextResponse, req: Request, userId: number, id: string) {
  const name = cookieName(userId);
  if (!req.headers.get("cookie")?.includes(name + "=")) {
    res.cookies.set(name, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 180 });
  }
  return res;
}
export async function GET(req: Request) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "برای استفاده از چت پشتیبانی ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const id = conversation(req, user.id);
  const rows = await db.select().from(supportMessages).where(eq(supportMessages.conversationId, id)).orderBy(asc(supportMessages.id));
  return attachConversationCookie(NextResponse.json({ messages: rows }), req, user.id, id);
}
export async function POST(req: Request) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "برای ارسال پیام به پشتیبانی ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const id = conversation(req, user.id);
  const body = await req.json().catch(() => ({})) as { message?: string };
  const message = String(body.message ?? "").trim().slice(0, 3000);
  if (!message) return NextResponse.json({ error: "متن پیام خالی است" }, { status: 400 });
  await db.insert(supportMessages).values({ conversationId: id, sender: "user", name: user.username, body: message });
  return attachConversationCookie(NextResponse.json({ ok: true }), req, user.id, id);
}
