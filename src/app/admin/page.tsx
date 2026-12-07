import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { LoginForm } from "@/components/admin/LoginForm";
import { isAdmin } from "@/lib/auth";
import { unreadCount } from "@/lib/server-db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل مدیریت | BERMOODA", robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) return <LoginForm />;
  const unread = await unreadCount();
  return <AdminPanel initialUnread={unread} />;
}
