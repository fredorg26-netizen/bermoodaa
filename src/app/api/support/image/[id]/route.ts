import { eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";
import { convoId } from "@/lib/support";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  await ensureReady();
  const id = Number((await ctx.params).id);
  const notFound = () => new Response("not found", { status: 404 });
  if (!Number.isInteger(id)) return notFound();
  const [row] = await db.select({ convo: supportMessages.conversationId, mime: supportMessages.imageMime, data: supportMessages.imageData }).from(supportMessages).where(eq(supportMessages.id, id)).limit(1);
  if (!row || !row.mime) return notFound();
  if (!(await isAdmin())) {
    const user = await currentUser();
    if (!user || row.convo !== convoId(user.id)) return notFound();
  }
  return new Response(new Uint8Array(Buffer.from(row.data, "base64")), {
    headers: { "Content-Type": row.mime, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
