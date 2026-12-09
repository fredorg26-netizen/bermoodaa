import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";
import { publicColumns } from "@/lib/support";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };
export async function GET(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const { id } = await ctx.params;
  const rows = await db.select(publicColumns).from(supportMessages).where(eq(supportMessages.conversationId, id)).orderBy(asc(supportMessages.id));
  await db.update(supportMessages).set({ read: true }).where(and(eq(supportMessages.conversationId, id), eq(supportMessages.sender, "user")));
  return NextResponse.json({ messages: rows });
}
