import { NextResponse } from "next/server";
import { db } from "@/db";
import { discounts, messages } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";
import { findDiscount, DISCOUNT_EXHAUSTED } from "@/lib/discount";

export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 5) {
    return NextResponse.json({ error: "تعداد درخواست‌ها زیاد است، کمی بعد تلاش کنید" }, { status: 429 });
  }
  recent.push(now);
  hits.set(ip, recent);

  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "برای ثبت سفارش ابتدا وارد حساب کاربری شوید" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = user.username;
  const contact = user.messengerId;
  const service = String(body.service ?? "").trim().slice(0, 150);
  const message = String(body.message ?? "").trim().slice(0, 3000);
  const discountCode = String(body.discountCode ?? "").trim().toUpperCase().slice(0, 60);
  const finalPrice = String(body.finalPrice ?? "").trim().slice(0, 120);
  if (!service) return NextResponse.json({ error: "لطفاً پلن یا خدمت موردنظر را انتخاب کنید" }, { status: 400 });
  if (!message) return NextResponse.json({ error: "توضیحات سفارش الزامی است" }, { status: 400 });
  if (discountCode) {
    const found = await findDiscount(discountCode);
    if ("error" in found) return NextResponse.json({ error: found.error }, { status: 400 });
    const redeemed = await db.update(discounts).set({ used: sql<number>`${discounts.used} + 1` })
      .where(and(eq(discounts.id, found.discount.id), eq(discounts.active, true), sql`(${discounts.expiresAt} IS NULL OR ${discounts.expiresAt} > now())`, sql`(${discounts.capacity} = 0 OR ${discounts.used} < ${discounts.capacity})`))
      .returning({ id: discounts.id });
    if (!redeemed.length) return NextResponse.json({ error: DISCOUNT_EXHAUSTED }, { status: 400 });
  }
  await db.insert(messages).values({
    name,
    contact,
    service,
    message: discountCode ? `${message} | کد تخفیف: ${discountCode}` : message,
    finalPrice,
  });
  return NextResponse.json({ ok: true });
}
