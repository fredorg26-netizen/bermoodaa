import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages, users } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/server-db";
import { convoId } from "@/lib/support";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await ensureReady();
  const [rows, unread] = await Promise.all([
    db.select({ id: users.id, username: users.username, messengerId: users.messengerId, role: users.role, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt)),
    db.select({ conv: supportMessages.conversationId, c: sql<number>`count(*)::int` }).from(supportMessages).where(and(eq(supportMessages.sender, "user"), eq(supportMessages.read, false))).groupBy(supportMessages.conversationId),
  ]);
  const map = new Map(unread.map((u) => [u.conv, u.c]));
  return NextResponse.json({ users: rows.map((u) => ({ ...u, unread: map.get(convoId(u.id)) ?? 0 })) });
}
