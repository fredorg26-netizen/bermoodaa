import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { publicChatMessages } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

const LIMIT = 150;

export async function GET() {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "برای استفاده از چت عمومی ابتدا وارد حساب کاربری شوید." }, { status: 401 });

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
    .limit(LIMIT);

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

  return NextResponse.json({
    me: { id: user.id, username: user.username },
    messages: messages.map((m) => ({
      ...m,
      replyTo: m.replyToId ? replies[m.replyToId] ?? null : null,
    })),
  });
}

export async function POST(req: Request) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "برای ارسال پیام ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { message?: string; replyToId?: number | null };
  const message = String(body.message ?? "").trim().slice(0, 2000);
  if (!message) return NextResponse.json({ error: "متن پیام خالی است" }, { status: 400 });

  let replyToId: number | null = null;
  if (body.replyToId != null) {
    const id = Number(body.replyToId);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "پیام پاسخ نامعتبر است" }, { status: 400 });
    const [exists] = await db.select({ id: publicChatMessages.id }).from(publicChatMessages).where(eq(publicChatMessages.id, id)).limit(1);
    if (!exists) return NextResponse.json({ error: "پیام موردنظر برای پاسخ یافت نشد" }, { status: 400 });
    replyToId = id;
  }

  const [row] = await db
    .insert(publicChatMessages)
    .values({
      userId: user.id,
      username: user.username,
      body: message,
      replyToId,
    })
    .returning({ id: publicChatMessages.id });

  return NextResponse.json({ ok: true, id: row.id });
}
