"use client";
import { useCallback, useEffect, useState } from "react";

type UserRow = { id: number; username: string; messengerId: string; createdAt: string; unread: number; role?: string };

const ROLE_LABEL: Record<string, string> = {
  user: "کاربر",
  manager: "مدیر",
  owner: "مالک",
};

export function UsersManager({ onMessage }: { onMessage: (conversationId: string) => void }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/users", { cache: "no-store" });
    if (r.ok) setUsers(((await r.json()) as { users: UserRow[] }).users);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const q = query.trim().toLowerCase();
  const list = q ? users.filter((u) => u.username.toLowerCase().includes(q) || u.messengerId.toLowerCase().includes(q)) : users;
  const sel = users.find((u) => u.id === selected) ?? null;

  async function copyId(u: UserRow) {
    try { await navigator.clipboard.writeText(u.messengerId); setCopied(u.id); setTimeout(() => setCopied(null), 1500); } catch {}
  }

  async function removeUser(u: UserRow) {
    if (!window.confirm(`حساب «${u.username}» برای همیشه حذف شود؟\nپیام‌های پشتیبانی و چت عمومی این کاربر هم پاک می‌شود.`)) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d as { error?: string }).error || "حذف انجام نشد");
      if (selected === u.id) setSelected(null);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "حذف انجام نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h2 className="mb-6 text-2xl font-extrabold text-white">
        👥 کاربران ثبت‌نام‌شده
        <span className="mr-3 rounded-full bg-white/10 px-3 py-0.5 text-sm font-normal text-slate-300">{users.length.toLocaleString("fa-IR")}</span>
      </h2>
      <input className="inp mb-4" placeholder="جستجو بر اساس نام کاربری یا آیدی..." value={query} onChange={(e) => setQuery(e.target.value)} />
      {loading ? (
        <div className="py-20 text-center text-slate-500">در حال بارگذاری...</div>
      ) : list.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-400">کاربری پیدا نشد.</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-2">
            {list.map((u) => (
              <div key={u.id} onClick={() => setSelected(u.id)} className={`glass flex cursor-pointer flex-wrap items-center gap-4 rounded-2xl p-4 transition ${selected === u.id ? "border-violet-400/60" : "hover:border-white/25"}`}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 font-bold text-white">{u.username.trim().charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold text-white">
                    {u.username}
                    {u.role && u.role !== "user" && (
                      <span className={`mr-1 rounded-full px-2 py-0.5 text-[10px] ${u.role === "owner" ? "bg-amber-500/30 text-amber-200" : "bg-violet-500/30 text-violet-200"}`}>
                        {ROLE_LABEL[u.role] || u.role}
                      </span>
                    )}
                    {u.unread > 0 && <span className="mr-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px]">{u.unread} پیام جدید</span>}
                  </div>
                  <div className="mt-0.5 truncate text-sm text-slate-400">آیدی: <span dir="ltr">{u.messengerId || "—"}</span></div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); onMessage(`u-${u.id}`); }} className="btn-primary px-4 py-2 text-sm">💬 پیام</button>
                <button
                  disabled={busy}
                  onClick={(e) => { e.stopPropagation(); removeUser(u); }}
                  className="rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-300 hover:bg-red-500/40 disabled:opacity-50"
                  title="حذف کامل حساب"
                >
                  🗑️ حذف
                </button>
              </div>
            ))}
          </div>
          <aside className="glass h-fit rounded-2xl p-5 lg:sticky lg:top-24">
            {!sel ? (
              <p className="text-center text-sm text-slate-400">برای دیدن پروفایل، یک کاربر را انتخاب کنید.</p>
            ) : (
              <div className="text-center">
                <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-3xl font-black text-white">{sel.username.trim().charAt(0).toUpperCase()}</span>
                <h3 className="mt-3 text-xl font-black text-white">{sel.username}</h3>
                {sel.role && sel.role !== "user" && (
                  <span className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs ${sel.role === "owner" ? "bg-amber-500/30 text-amber-200" : "bg-violet-500/30 text-violet-200"}`}>
                    {ROLE_LABEL[sel.role] || sel.role}
                  </span>
                )}
                <dl className="mt-4 space-y-3 text-right text-sm">
                  <div className="rounded-xl bg-white/5 p-3"><dt className="text-xs text-slate-400">آیدی پیام‌رسان (ایتا / بله / روبیکا)</dt><dd dir="ltr" className="mt-1 break-all text-left text-white">{sel.messengerId || "—"}</dd></div>
                  <div className="rounded-xl bg-white/5 p-3"><dt className="text-xs text-slate-400">تاریخ ثبت‌نام</dt><dd className="mt-1 text-white">{new Date(sel.createdAt).toLocaleString("fa-IR")}</dd></div>
                  <div className="rounded-xl bg-white/5 p-3"><dt className="text-xs text-slate-400">شناسه کاربر</dt><dd className="mt-1 text-white">{sel.id.toLocaleString("fa-IR")}</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => onMessage(`u-${sel.id}`)} className="btn-primary flex-1 py-2.5 text-sm">💬 ارسال پیام</button>
                  <button onClick={() => copyId(sel)} className="btn-ghost px-4 text-sm">{copied === sel.id ? "کپی شد ✓" : "کپی آیدی"}</button>
                  <button
                    disabled={busy}
                    onClick={() => removeUser(sel)}
                    className="w-full rounded-xl bg-red-500/20 py-2.5 text-sm text-red-300 hover:bg-red-500/40 disabled:opacity-50"
                  >
                    🗑️ حذف کامل حساب
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
