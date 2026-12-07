import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/auth";
import { entities } from "@/lib/entities";
import { sanitize } from "@/lib/sanitize";
import { ensureReady, listEntity, tableMap, type EntityKey } from "@/lib/server-db";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ entity: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { entity } = await ctx.params;
  if (!(entity in tableMap)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const rows = await listEntity(entity as EntityKey);
  return NextResponse.json({ rows });
}

export async function POST(req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { entity } = await ctx.params;
  const cfg = entities.find((e) => e.key === entity);
  if (!cfg || !(entity in tableMap)) return NextResponse.json({ error: "not found" }, { status: 404 });
  await ensureReady();
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const values = sanitize(cfg, body, false);
    const table = tableMap[entity as EntityKey] as unknown as Parameters<typeof db.insert>[0];
    const inserted = await db.insert(table).values(values as never).returning();
    return NextResponse.json({ row: inserted[0] });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "خطا" }, { status: 400 });
  }
}
