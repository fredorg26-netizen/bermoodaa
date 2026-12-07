import { NextResponse } from "next/server";
import { checkCredentials, COOKIE_NAME, cookieOptions, createToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { id?: string; password?: string };
  const ok = checkCredentials(String(body.id ?? "").trim(), String(body.password ?? ""));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 700));
    return NextResponse.json({ ok: false, error: "آیدی یا رمز عبور اشتباه است" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, createToken(), cookieOptions);
  return res;
}
