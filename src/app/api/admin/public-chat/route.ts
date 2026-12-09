import { NextResponse } from "next/server";
import { desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { publicChatMessages } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();

  const rows = await db
    .select({
      id: publicChatMessages.id,
      userId: publicChatMessages.userId,
      username: publicChatMessages.username,
      body: publicChatMessages.body,
      replyToId: publicChatMessages.replyToId,
      createdAt: publicChatMessages.createdAt,
      updatedAt: publicChatMessages.updatedAt,
    })
    .from(publicChatMessages)
    .orderBy(desc(publicChatMessages.id))
    .limit(300);

  const messages = rows.reverse();
  const replyIds = [...new Set(messages.map((m) => m.replyToId).filter((x): x is number => !!x))];
  let replies: Record<number, { id: number; username: string; body: string }> = {};
  if (replyIds.length) {
    const rrows = await db
      .select({
        id: publicChatMessages.id,
        username: publicChatMessages.username,
        body: publicChatMessages.body,
      })
      .from(publicChatMessages)
      .where(inArray(publicChatMessages.id, replyIds));
    replies = Object.fromEntries(rrows.map((r) => [r.id, r]));
  }

  const users = Array.from(
    new Map(messages.map((m) => [m.userId, { id: m.userId, username: m.username }])).values(),
  );

  return NextResponse.json({
    messages: messages.map((m) => ({
      ...m,
      replyTo: m.replyToId ? replies[m.replyToId] ?? null : null,
    })),
    users,
  });
}
