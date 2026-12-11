import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";

const OWNER_COOKIE = "bermooda_owner";
const OWNER_PASSWORD = "tarzamli1326";
const MAX_AGE = 60 * 60 * 12; // 12 hours
const SECRET =
  process.env.ADMIN_SECRET ||
  crypto.createHash("sha256").update("bermooda-owner-panel").digest("hex");

function sign(payload: string) {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
}
function makeToken() {
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = String(exp);
  return `${payload}.${sign(payload)}`;
}
function verifyOwnerToken(token?: string) {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(payload);
  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(sig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  } catch {
    return false;
  }
  return Number(payload) > Date.now();
}

export async function isOwnerUnlocked() {
  const store = await cookies();
  return verifyOwnerToken(store.get(OWNER_COOKIE)?.value);
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const unlocked = await isOwnerUnlocked();
  if (!unlocked) return NextResponse.json({ unlocked: false });
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      messengerId: users.messengerId,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));
  return NextResponse.json({ unlocked: true, users: rows });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { password?: string; action?: string };
  const action = String(body.action || "unlock");

  if (action === "lock") {
    const res = NextResponse.json({ ok: true, unlocked: false });
    res.cookies.set(OWNER_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
    return res;
  }

  const password = String(body.password ?? "");
  if (password !== OWNER_PASSWORD) {
    return NextResponse.json({ error: "رمز عبور نادرست است" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, unlocked: true });
  res.cookies.set(OWNER_COOKIE, makeToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await isOwnerUnlocked())) return NextResponse.json({ error: "پنل مالک قفل است" }, { status: 403 });
  await ensureReady();
  const body = (await req.json().catch(() => ({}))) as { userId?: number; role?: string };
  const userId = Number(body.userId);
  const role = String(body.role || "").trim().toLowerCase();
  if (!Number.isInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "شناسه کاربر نامعتبر است" }, { status: 400 });
  }
  if (!["user", "manager", "owner"].includes(role)) {
    return NextResponse.json({ error: "نقش نامعتبر است (user / manager / owner)" }, { status: 400 });
  }
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
  if (!u) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
  await db.update(users).set({ role }).where(eq(users.id, userId));
  return NextResponse.json({ ok: true, userId, role });
}
