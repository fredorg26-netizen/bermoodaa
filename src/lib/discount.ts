import { eq } from "drizzle-orm";
import { db } from "@/db";
import { discounts } from "@/db/schema";

export const DISCOUNT_INVALID = "کد تخفیف نامعتبر است";
export const DISCOUNT_EXHAUSTED = "زمان یا ظرفیت استفاده از این کد تخفیف به اتمام رسیده است";

type Discount = typeof discounts.$inferSelect;

export async function findDiscount(code: string): Promise<{ discount: Discount } | { error: string; status: number }> {
  const [d] = await db.select().from(discounts).where(eq(discounts.code, code)).limit(1);
  if (!d || !d.active) return { error: DISCOUNT_INVALID, status: 404 };
  if ((d.expiresAt && d.expiresAt.getTime() <= Date.now()) || (d.capacity > 0 && d.used >= d.capacity)) {
    return { error: DISCOUNT_EXHAUSTED, status: 410 };
  }
  return { discount: d };
}
