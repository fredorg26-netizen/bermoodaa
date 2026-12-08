import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";
const cookieName = "bermooda_support_id";

async function conversation(req: Request) {
  return req.headers.get("cookie")?.split(";").map(v => v.trim()).find(v => v.startsWith(cookieName + "="))?.slice(cookieName.length + 1) || randomUUID();
}

export async function GET(req: Request) {
  await ensureReady();
  const id = await conversation(req);
  const rows = await db.select().from(supportMessages).where(eq(supportMessages.conversationId, id)).orderBy(asc(supportMessages.id));
  const res = NextResponse.json({ messages: rows });
  if (!req.headers.get("cookie")?.includes(cookieName + "=")) res.cookies.set(cookieName, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 180 });
  return res;
}

export async function POST(req: Request) {
  await ensureReady();
  const id = await conversation(req);
  const body = await req.json().catch(() => ({})) as { message?: string; name?: string };
  const message = String(body.message ?? "").trim().slice(0, 3000);
  const name = String(body.name ?? "کاربر سایت").trim().slice(0, 100) || "کاربر سایت";
  if (!message) return NextResponse.json({ error: "متن پیام خالی است" }, { status: 400 });
  await db.insert(supportMessages).values({ conversationId: id, sender: "user", name, body: message });
  const res = NextResponse.json({ ok: true });
  if (!req.headers.get("cookie")?.includes(cookieName + "=")) res.cookies.set(cookieName, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 180 });
  return res;
}
