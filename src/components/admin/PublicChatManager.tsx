"use client";

import { useCallback, useEffect, useState } from "react";

type ReplyTo = { id: number; username: string; body: string };
type ChatMessage = {
  id: number;
  userId: number;
  username: string;
  body: string;
  replyToId: number | null;
  replyTo: ReplyTo | null;
  createdAt: string;
};
type ChatUser = { id: number; username: string };

export function PublicChatManager() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [filterUser, setFilterUser] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/public-chat", { cache: "no-store" });
      if (!r.ok) throw new Error("خطا در دریافت چت عمومی");
      const j = await r.json();
      setMessages(j.messages || []);
      setUsers(j.users || []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  async function remove(id: number) {
    if (!window.confirm("این پیام برای همیشه حذف شود؟")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/public-chat/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("حذف ناموفق بود");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حذف ناموفق");
    } finally {
      setBusy(false);
    }
  }

  const filtered = filterUser === "all" ? messages : messages.filter((m) => m.userId === filterUser);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">چت عمومی کاربران</h2>
        <p className="mt-2 text-slate-400">مشاهده و مدیریت کامل پیام‌های چت عمومی و کاربران شرکت‌کننده.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass rounded-2xl p-4">
          <div className="text-sm text-slate-400">کل پیام‌ها</div>
          <div className="mt-1 text-2xl font-black text-white">{messages.length.toLocaleString("fa-IR")}</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <div className="text-sm text-slate-400">کاربران فعال در چت</div>
          <div className="mt-1 text-2xl font-black text-white">{users.length.toLocaleString("fa-IR")}</div>
        </div>
        <div className="glass rounded-2xl p-4">
          <label className="mb-1 block text-sm text-slate-400">فیلتر کاربر</label>
          <select
            className="inp"
            value={filterUser === "all" ? "all" : String(filterUser)}
            onChange={(e) => setFilterUser(e.target.value === "all" ? "all" : Number(e.target.value))}
          >
            <option value="all">همه کاربران</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                @{u.username}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      <div className="glass overflow-hidden rounded-3xl">
        <div className="border-b border-white/10 px-5 py-3 text-sm font-semibold text-slate-300">
          پیام‌ها {filterUser !== "all" && <span className="text-violet-300">(فیلتر شده)</span>}
        </div>
        {loading ? (
          <div className="p-8 text-center text-slate-400">در حال بارگذاری...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-400">پیامی وجود ندارد.</div>
        ) : (
          <div className="max-h-[70vh] space-y-3 overflow-y-auto p-4">
            {filtered.map((m) => (
              <div key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-cyan-600 to-blue-600 text-sm font-bold text-white">
                      {m.username.trim().charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <div className="font-semibold text-white">@{m.username}</div>
                      <div className="text-[11px] text-slate-500">شناسه کاربر: {m.userId}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <time className="text-xs text-slate-500">{new Date(m.createdAt).toLocaleString("fa-IR")}</time>
                    <button disabled={busy} onClick={() => remove(m.id)} className="rounded-lg bg-red-500/20 px-3 py-1 text-xs text-red-300 hover:bg-red-500/40">
                      حذف
                    </button>
                  </div>
                </div>
                {m.replyTo && (
                  <div className="mb-2 rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
                    پاسخ به @{m.replyTo.username}: {m.replyTo.body.slice(0, 120)}
                    {m.replyTo.body.length > 120 ? "…" : ""}
                  </div>
                )}
                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-200">{m.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass rounded-3xl p-5">
        <h3 className="mb-3 font-bold text-white">کاربران شرکت‌کننده در چت</h3>
        {users.length === 0 ? (
          <p className="text-sm text-slate-400">هنوز کاربری در چت عمومی پیام نداده است.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => setFilterUser(u.id)}
                className={`rounded-full border px-3 py-1.5 text-sm transition ${
                  filterUser === u.id
                    ? "border-cyan-400 bg-cyan-600/30 text-white"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                @{u.username}
              </button>
            ))}
            {filterUser !== "all" && (
              <button onClick={() => setFilterUser("all")} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-400">
                نمایش همه
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
