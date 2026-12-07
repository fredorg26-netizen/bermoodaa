import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const n = Number(id);
  if (!Number.isInteger(n)) return new Response("Not found", { status: 404 });
  await ensureReady();
  const rows = await db.select().from(media).where(eq(media.id, n)).limit(1);
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  const buf = Buffer.from(row.data, "base64");
  return new Response(buf, {
    headers: {
      "Content-Type": row.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
