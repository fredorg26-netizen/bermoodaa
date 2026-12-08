import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";
import { hashPassword, makeRecoveryToken, recoveryHash, makeUserSession, USER_COOKIE, userCookieOptions } from "@/lib/user-auth";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  await ensureReady(); const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const username = String(body.username ?? "").trim().toLowerCase(); const password = String(body.password ?? ""); const messengerId = String(body.messengerId ?? "").trim().slice(0, 120);
  if (!/^[a-z0-9_.-]{3,60}$/.test(username)) return NextResponse.json({ error: "نام کاربری باید ۳ تا ۶۰ کاراکتر و شامل حروف انگلیسی، عدد یا . _ - باشد" }, { status: 400 });
  if (!/^\d{4,}$/.test(password)) return NextResponse.json({ error: "رمز عبور باید حداقل ۴ رقم باشد" }, { status: 400 });
  if (!messengerId) return NextResponse.json({ error: "آیدی ایتا، بله یا روبیکا را وارد کنید" }, { status: 400 });
  const exists = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
  if (exists.length) return NextResponse.json({ error: "این نام کاربری قبلاً ثبت شده است" }, { status: 409 });
  const token = makeRecoveryToken();
  const [user] = await db.insert(users).values({ username, passwordHash: hashPassword(password), recoveryHash: recoveryHash(token), messengerId }).returning({ id: users.id, username: users.username });
  const res = NextResponse.json({ ok: true, user, recoveryToken: token }); res.cookies.set(USER_COOKIE, makeUserSession(user.id), userCookieOptions); return res;
}
