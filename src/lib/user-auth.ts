import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export const USER_COOKIE = "bermooda_user";
const SECRET = process.env.USER_AUTH_SECRET || process.env.ADMIN_SECRET || (process.env.NODE_ENV === "production" ? "" : "bermooda-local-user-auth-secret");
if (process.env.NODE_ENV === "production" && SECRET.length < 32) throw new Error("Production requires USER_AUTH_SECRET or ADMIN_SECRET with at least 32 characters.");
const MAX_AGE = 60 * 60 * 24 * 30;
const hash = (v: string) => crypto.createHash("sha256").update(v).digest("hex");
const sign = (v: string) => crypto.createHmac("sha256", SECRET).update(v).digest("hex");
export function hashPassword(v: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(v, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
export function verifyPassword(v: string, stored: string) {
  const [salt, key] = stored.split(":"); if (!salt || !key) return false;
  const actual = crypto.scryptSync(v, salt, 64);
  return crypto.timingSafeEqual(actual, Buffer.from(key, "hex"));
}
export function makeRecoveryToken() { return `BR-${crypto.randomBytes(5).toString("hex").toUpperCase()}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`; }
export function recoveryHash(v: string) { return hash(v.trim().toUpperCase()); }
export function makeUserSession(id: number) { const payload = `${id}.${Date.now() + MAX_AGE * 1000}`; return `${payload}.${sign(payload)}`; }
export function verifyUserSession(token?: string) {
  if (!token) return null; const parts = token.split("."); if (parts.length !== 3) return null;
  const payload = `${parts[0]}.${parts[1]}`; const expected = sign(payload);
  const a = Buffer.from(expected), b = Buffer.from(parts[2]); if (a.length !== b.length || !crypto.timingSafeEqual(a,b) || Number(parts[1]) < Date.now()) return null;
  const id = Number(parts[0]); return Number.isInteger(id) && id > 0 ? id : null;
}
export async function currentUser() {
  const store = await cookies(); const id = verifyUserSession(store.get(USER_COOKIE)?.value); if (!id) return null;
  const [user] = await db.select({ id: users.id, username: users.username, messengerId: users.messengerId }).from(users).where(eq(users.id,id)).limit(1); return user || null;
}
export const userCookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE };
