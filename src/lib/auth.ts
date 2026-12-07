import crypto from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE_NAME = "bermooda_admin";
const MAX_AGE = 60 * 60 * 24 * 7;

const isProduction = process.env.NODE_ENV === "production";
const ADMIN_ID = process.env.ADMIN_ID ?? (isProduction ? "" : "crismas710");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? (isProduction ? "" : "taha77109");
const configuredSecret = process.env.ADMIN_SECRET;

if (
  isProduction &&
  (!ADMIN_ID || ADMIN_PASSWORD.length < 12 || !configuredSecret || configuredSecret.length < 32)
) {
  throw new Error(
    "Production requires ADMIN_ID, ADMIN_PASSWORD (at least 12 characters), and ADMIN_SECRET (at least 32 characters).",
  );
}

const SECRET =
  configuredSecret ??
  crypto.createHash("sha256").update(`bermooda|${ADMIN_ID}|${ADMIN_PASSWORD}`).digest("hex");

function hmac(payload: string) {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
}

function safeEqual(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function checkCredentials(id: string, password: string) {
  const a = safeEqual(id, ADMIN_ID);
  const b = safeEqual(password, ADMIN_PASSWORD);
  return a && b;
}

export function createToken() {
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = String(exp);
  return `${payload}.${hmac(payload)}`;
}

export function verifyToken(token: string | undefined) {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  if (!safeEqual(hmac(payload), sig)) return false;
  return Number(payload) > Date.now();
}

export async function isAdmin() {
  const store = await cookies();
  return verifyToken(store.get(COOKIE_NAME)?.value);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};
