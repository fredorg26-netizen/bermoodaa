"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type OwnerUser = {
  id: number;
  username: string;
  messengerId: string;
  role: string;
  createdAt: string;
};

const ROLE_LABEL: Record<string, string> = {
  user: "کاربر عادی",
  manager: "مدیر",
  owner: "مالک",
};

export function OwnerPanel() {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [users, setUsers] = useState<OwnerUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/admin/owner", { cache: "no-store" });
      if (!r.ok) throw new Error("دسترسی مجاز نیست");
      const d = (await r.json()) as { unlocked: boolean; users?: OwnerUser[] };
      setUnlocked(Boolean(d.unlocked));
      setUsers(d.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا");
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, action: "unlock" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "ورود ناموفق بود");
      setPassword("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ورود ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    setBusy(true);
    await fetch("/api/admin/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "lock" }),
    });
    setUnlocked(false);
    setUsers([]);
    setBusy(false);
  }

  async function setRole(userId: number, role: string) {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await fetch("/api/admin/owner", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "تغییر نقش انجام نشد");
      setMsg(`نقش «${ROLE_LABEL[role] || role}» برای کاربر اعمال شد.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تغییر نقش انجام نشد");
    } finally {
      setBusy(false);
    }
  }

  const q = query.trim().toLowerCase();
  const list = q
    ? users.filter((u) => u.username.toLowerCase().includes(q) || u.messengerId.toLowerCase().includes(q))
    : users;

  if (loading) {
    return <div className="py-20 text-center text-slate-500">در حال بارگذاری...</div>;
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md">
        <h2 className="mb-2 text-2xl font-extrabold text-white">👑 پنل مالک</h2>
        <p className="mb-6 text-sm text-slate-400">این بخش محافظت‌شده است. برای ورود رمز عبور مالک را وارد کنید.</p>
        <form onSubmit={unlock} className="glass space-y-4 rounded-3xl p-6">
          <label className="block space-y-1.5">
            <span className="text-sm text-slate-300">رمز عبور مالک</span>
            <input
              type="password"
              className="inp"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="رمز عبور"
              autoComplete="current-password"
              required
            />
          </label>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <button disabled={busy || !password} className="btn-primary w-full py-3 disabled:opacity-50">
            {busy ? "در حال بررسی..." : "ورود به پنل مالک"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-white">👑 پنل مالک</h2>
          <p className="mt-1 text-sm text-slate-400">ارتقا و مدیریت نقش حساب‌های ثبت‌نام‌شده</p>
        </div>
        <button onClick={lock} disabled={busy} className="rounded-full bg-red-500/20 px-4 py-2 text-sm text-red-300 hover:bg-red-500/40">
          قفل کردن پنل
        </button>
      </div>

      <div className="mb-4 rounded-2xl border border-amber-400/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
        نقش‌ها: <b>کاربر عادی</b> · <b>مدیر</b> · <b>مالک</b> — می‌توانید نقش هر حساب (از جمله حساب خودتان) را تغییر دهید.
      </div>

      <input
        className="inp mb-4"
        placeholder="جستجو بر اساس نام کاربری یا آیدی..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {error && <p className="mb-3 text-sm text-red-300">{error}</p>}
      {msg && <p className="mb-3 text-sm text-emerald-300">{msg}</p>}

      {list.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-400">کاربری پیدا نشد.</div>
      ) : (
        <div className="space-y-2">
          {list.map((u) => (
            <div key={u.id} className="glass flex flex-wrap items-center gap-4 rounded-2xl p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-500 to-orange-600 font-bold text-white">
                {u.username.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-white">
                  {u.username}
                  <span
                    className={`mr-2 rounded-full px-2 py-0.5 text-[10px] ${
                      u.role === "owner"
                        ? "bg-amber-500/30 text-amber-200"
                        : u.role === "manager"
                          ? "bg-violet-500/30 text-violet-200"
                          : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {ROLE_LABEL[u.role] || u.role}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-400">
                  آیدی: <span dir="ltr">{u.messengerId || "—"}</span> · #{u.id}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={busy || u.role === "user"}
                  onClick={() => setRole(u.id, "user")}
                  className="rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20 disabled:opacity-40"
                >
                  کاربر عادی
                </button>
                <button
                  disabled={busy || u.role === "manager"}
                  onClick={() => setRole(u.id, "manager")}
                  className="rounded-lg bg-violet-600/30 px-3 py-1.5 text-xs text-violet-200 hover:bg-violet-600/50 disabled:opacity-40"
                >
                  مدیر
                </button>
                <button
                  disabled={busy || u.role === "owner"}
                  onClick={() => setRole(u.id, "owner")}
                  className="rounded-lg bg-amber-600/30 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-600/50 disabled:opacity-40"
                >
                  مالک
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
