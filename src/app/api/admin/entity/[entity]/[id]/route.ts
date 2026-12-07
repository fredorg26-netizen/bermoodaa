import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/auth";
import { entities } from "@/lib/entities";
import { sanitize } from "@/lib/sanitize";
import { ensureReady, tableMap, type EntityKey } from "@/lib/server-db";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ entity: string; id: string }> };

function resolve(entity: string, idRaw: string) {
  const cfg = entities.find((e) => e.key === entity);
  const id = Number(idRaw);
  if (!cfg || !(entity in tableMap) || !Number.isInteger(id)) return null;
  const table = tableMap[entity as EntityKey] as unknown as typeof import("@/db/schema").services;
  return { cfg, id, table };
}

export async function PUT(req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { entity, id: idRaw } = await ctx.params;
  const r = resolve(entity, idRaw);
  if (!r) return NextResponse.json({ error: "not found" }, { status: 404 });
  await ensureReady();
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const values = sanitize(r.cfg, body, true);
    const updated = await db.update(r.table).set(values as never).where(eq(r.table.id, r.id)).returning();
    return NextResponse.json({ row: updated[0] });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "خطا" }, { status: 400 });
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { entity, id: idRaw } = await ctx.params;
  const r = resolve(entity, idRaw);
  if (!r) return NextResponse.json({ error: "not found" }, { status: 404 });
  await ensureReady();
  await db.delete(r.table).where(eq(r.table.id, r.id));
  return NextResponse.json({ ok: true });
}
