import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { settingGroups } from "@/lib/entities";
import { ensureReady, getSettings } from "@/lib/server-db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ settings: await getSettings() });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const allowed = new Set(settingGroups.flatMap((g) => g.fields.map((f) => f.name)));
  for (const [key, val] of Object.entries(body)) {
    if (!allowed.has(key)) continue;
    const value = String(val ?? "").slice(0, 10000);
    await db
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } });
  }
  return NextResponse.json({ settings: await getSettings() });
}
