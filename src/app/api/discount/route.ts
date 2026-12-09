import { NextResponse } from "next/server";
import { ensureReady } from "@/lib/server-db";
import { findDiscount } from "@/lib/discount";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  await ensureReady();
  const body = await req.json().catch(() => ({})) as { code?: string };
  const code = String(body.code ?? "").trim().toUpperCase().slice(0, 60);
  if (!code) return NextResponse.json({ valid: false, error: "کد تخفیف را وارد کنید" }, { status: 400 });
  const r = await findDiscount(code);
  if ("error" in r) return NextResponse.json({ valid: false, error: r.error }, { status: r.status });
  return NextResponse.json({ valid: true, percent: r.discount.percent, code: r.discount.code });
}
