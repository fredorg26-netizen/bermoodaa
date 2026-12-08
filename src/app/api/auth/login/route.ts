import { NextResponse } from "next/server"; import { eq } from "drizzle-orm"; import { db } from "@/db"; import { users } from "@/db/schema"; import { ensureReady } from "@/lib/server-db"; import { verifyPassword, makeUserSession, USER_COOKIE, userCookieOptions, recoveryHash } from "@/lib/user-auth";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  await ensureReady(); const b = await req.json().catch(() => ({})) as Record<string, unknown>; const mode = String(b.mode ?? "password"); const username = String(b.username ?? "").trim().toLowerCase();
  let user: typeof users.$inferSelect | undefined;
  if (mode === "recovery") { const token = String(b.token ?? "").trim(); if (!token) return NextResponse.json({ error: "توکن بازیابی را وارد کنید" }, { status: 400 }); [user] = await db.select().from(users).where(eq(users.recoveryHash, recoveryHash(token))).limit(1); }
  else { const password = String(b.password ?? ""); [user] = await db.select().from(users).where(eq(users.username, username)).limit(1); if (!user || !verifyPassword(password, user.passwordHash)) user = undefined; }
  if (!user) return NextResponse.json({ error: mode === "recovery" ? "توکن بازیابی نامعتبر است" : "نام کاربری یا رمز عبور اشتباه است" }, { status: 401 });
  const res = NextResponse.json({ ok: true, user: { id: user.id, username: user.username, messengerId: user.messengerId } }); res.cookies.set(USER_COOKIE, makeUserSession(user.id), userCookieOptions); return res;
}
