import { NextResponse } from "next/server";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";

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

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(body.name ?? "").trim().slice(0, 100);
  const contact = String(body.contact ?? "").trim().slice(0, 150);
  const service = String(body.service ?? "").trim().slice(0, 150);
  const message = String(body.message ?? "").trim().slice(0, 3000);
  if (!name || !contact) {
    return NextResponse.json({ error: "نام و راه ارتباطی الزامی است" }, { status: 400 });
  }
  await ensureReady();
  await db.insert(messages).values({ name, contact, service, message });
  return NextResponse.json({ ok: true });
}
