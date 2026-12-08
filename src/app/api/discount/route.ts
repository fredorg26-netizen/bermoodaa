import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { discounts } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  await ensureReady();
  const body = await req.json().catch(() => ({})) as { code?: string };
  const code = String(body.code ?? "").trim().toUpperCase().slice(0, 60);
  if (!code) return NextResponse.json({ valid: false, error: "کد تخفیف را وارد کنید" }, { status: 400 });
  const rows = await db.select().from(discounts).where(and(eq(discounts.code, code), eq(discounts.active, true))).limit(1);
  const d = rows[0];
  if (!d || (d.capacity > 0 && d.used >= d.capacity)) return NextResponse.json({ valid: false, error: "کد تخفیف معتبر نیست یا ظرفیت آن تکمیل شده است" }, { status: 404 });
  return NextResponse.json({ valid: true, percent: d.percent, code: d.code });
}
