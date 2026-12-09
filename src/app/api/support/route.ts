import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages, users } from "@/db/schema";
import { ensureReady } from "@/lib/server-db";
import { currentUser } from "@/lib/user-auth";
import { convoId, parseImage, publicColumns } from "@/lib/support";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "برای استفاده از چت پشتیبانی ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const [fullUser] = await db
    .select({ supportBlocked: users.supportBlocked })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  const rows = await db.select(publicColumns).from(supportMessages).where(eq(supportMessages.conversationId, convoId(user.id))).orderBy(asc(supportMessages.id));
  return NextResponse.json({ messages: rows, blocked: Boolean(fullUser?.supportBlocked) });
}

export async function POST(req: Request) {
  await ensureReady();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "برای ارسال پیام به پشتیبانی ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const [fullUser] = await db
    .select({ supportBlocked: users.supportBlocked })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (fullUser?.supportBlocked) {
    return NextResponse.json({ error: "حساب شما برای ارسال پیام به پشتیبانی مسدود شده است." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({})) as { message?: string; image?: string };
  const message = String(body.message ?? "").trim().slice(0, 3000);
  let imageMime = "", imageData = "";
  if (body.image) {
    const img = parseImage(body.image);
    if (!img.ok) return NextResponse.json({ error: img.error }, { status: 400 });
    imageMime = img.mime; imageData = img.data;
  }
  if (!message && !imageMime) return NextResponse.json({ error: "متن پیام خالی است" }, { status: 400 });
  await db.insert(supportMessages).values({ conversationId: convoId(user.id), sender: "user", name: user.username, body: message, imageMime, imageData });
  return NextResponse.json({ ok: true });
}
