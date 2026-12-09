"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

type ReplyTo = { id: number; username: string; body: string };
type ChatMessage = {
  id: number;
  userId: number;
  username: string;
  body: string;
  replyToId: number | null;
  replyTo: ReplyTo | null;
  createdAt: string;
  updatedAt: string;
};

function avatarColor(name: string) {
  const colors = [
    "from-cyan-500 to-blue-600",
    "from-violet-500 to-fuchsia-600",
    "from-emerald-500 to-teal-600",
    "from-orange-500 to-rose-600",
    "from-sky-500 to-indigo-600",
    "from-pink-500 to-purple-600",
  ];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i) * (i + 1)) % colors.length;
  return colors[h];
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function PublicChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [me, setMe] = useState<{ id: number; username: string } | null>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) {
          setLoggedIn(Boolean(d?.user));
          setAuthChecked(true);
        }
      })
      .catch(() => {
        if (active) {
          setLoggedIn(false);
          setAuthChecked(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (!loggedIn) return;
    try {
      const r = await fetch("/api/public-chat", { cache: "no-store", credentials: "same-origin" });
      if (r.ok) {
        const j = await r.json();
        setMessages(j.messages || []);
        setMe(j.me || null);
      } else if (r.status === 401) setLoggedIn(false);
      else setError("دریافت پیام‌ها ناموفق بود.");
    } catch {
      setError("ارتباط با چت عمومی برقرار نشد.");
    }
  }, [loggedIn]);

  useEffect(() => {
    if (!loggedIn || !open) return;
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load, loggedIn, open]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [open, messages.length]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || !loggedIn) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/public-chat", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: value, replyToId: replyTo?.id ?? null }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "ارسال پیام ناموفق بود");
      setValue("");
      setReplyTo(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارسال پیام ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(id: number) {
    const message = editValue.trim();
    if (!message) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/public-chat/${id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "ویرایش پیام انجام نشد");
      setEditing(null);
      setEditValue("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ویرایش پیام انجام نشد");
    } finally {
      setBusy(false);
    }
  }

  async function deleteMessage(id: number) {
    if (!window.confirm("این پیام حذف شود؟")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/public-chat/${id}`, { method: "DELETE", credentials: "same-origin" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "حذف پیام انجام نشد");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حذف پیام انجام نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* پنل چت — جدا از دکمه تا روی موبایل از لبه خارج نشود */}
      {open && (
        <div className="fixed inset-x-2 bottom-[5.5rem] z-50 flex max-h-[min(78vh,640px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e1621] shadow-2xl shadow-black/60 sm:inset-x-auto sm:bottom-24 sm:left-5 sm:w-[min(94vw,380px)]">
          {/* هدر شبیه تلگرام */}
          <div className="flex items-center gap-3 border-b border-white/5 bg-[#17212b] px-3 py-2.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-lg text-white">
              👥
            </div>
            <div className="min-w-0 flex-1">
              <b className="block truncate text-sm text-white">چت عمومی</b>
              <p className="truncate text-[11px] text-slate-400">
                {loggedIn && messages.length
                  ? `${messages.length.toLocaleString("fa-IR")} پیام`
                  : "گفت‌وگو با کاربران سایت"}
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-full text-slate-300 hover:bg-white/10"
              aria-label="بستن"
            >
              ×
            </button>
          </div>

          {!authChecked ? (
            <div className="grid flex-1 place-items-center p-6 text-sm text-slate-400">در حال بررسی حساب کاربری...</div>
          ) : !loggedIn ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-cyan-500/15 text-3xl">🔒</div>
              <p className="leading-7 text-slate-300">برای شرکت در چت عمومی ابتدا وارد حساب کاربری شوید.</p>
              <a href="/account" className="btn-primary px-6 py-3">
                ورود / ثبت‌نام
              </a>
            </div>
          ) : (
            <>
              {/* لیست پیام‌ها */}
              <div
                ref={listRef}
                className="flex-1 space-y-1 overflow-y-auto bg-[#0e1621] px-2 py-3"
                style={{
                  backgroundImage:
                    "radial-gradient(ellipse at top, rgba(34,211,238,0.04), transparent 55%), radial-gradient(ellipse at bottom, rgba(59,130,246,0.03), transparent 50%)",
                }}
              >
                {messages.length === 0 && (
                  <div className="mx-auto max-w-[85%] rounded-2xl bg-[#182533] px-4 py-3 text-center text-xs leading-6 text-slate-400">
                    هنوز پیامی نیست. اولین نفر باشید و گفت‌وگو را شروع کنید!
                  </div>
                )}
                {messages.map((m, idx) => {
                  const mine = me && m.userId === me.id;
                  const prev = messages[idx - 1];
                  const showAvatar = !mine && (!prev || prev.userId !== m.userId);
                  const showName = !mine && showAvatar;
                  return (
                    <div
                      key={m.id}
                      className={`flex items-end gap-1.5 ${mine ? "flex-row-reverse" : "flex-row"} ${
                        showAvatar ? "mt-2" : "mt-0.5"
                      }`}
                    >
                      {/* آواتار */}
                      {!mine && (
                        <div className="mb-0.5 w-8 shrink-0">
                          {showAvatar ? (
                            <div
                              className={`grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${avatarColor(
                                m.username,
                              )}`}
                              title={m.username}
                            >
                              {m.username.trim().charAt(0).toUpperCase() || "?"}
                            </div>
                          ) : null}
                        </div>
                      )}

                      <div
                        className={`group relative max-w-[78%] rounded-2xl px-3 py-1.5 text-sm leading-6 text-white shadow-sm ${
                          mine
                            ? "rounded-bl-2xl rounded-br-md bg-[#2b5278]"
                            : "rounded-bl-md rounded-br-2xl bg-[#182533]"
                        }`}
                      >
                        {showName && (
                          <p className={`mb-0.5 text-[12px] font-semibold ${mine ? "text-cyan-200" : "text-cyan-300"}`}>
                            {m.username}
                          </p>
                        )}

                        {m.replyTo && (
                          <div
                            className={`mb-1.5 border-r-2 pr-2 text-[11px] leading-5 ${
                              mine ? "border-cyan-300/70 bg-black/15" : "border-cyan-400/60 bg-black/20"
                            } rounded-md px-2 py-1`}
                          >
                            <span className="font-semibold text-cyan-300">@{m.replyTo.username}</span>
                            <p className="truncate text-slate-300">
                              {m.replyTo.body.slice(0, 90)}
                              {m.replyTo.body.length > 90 ? "…" : ""}
                            </p>
                          </div>
                        )}

                        {editing === m.id ? (
                          <div className="space-y-2 py-1">
                            <textarea
                              rows={3}
                              autoFocus
                              className="w-full min-h-20 rounded-xl border border-white/15 bg-black/30 p-2 text-sm text-white outline-none"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                            />
                            <div className="flex gap-2">
                              <button
                                disabled={busy || !editValue.trim()}
                                onClick={() => saveEdit(m.id)}
                                className="rounded-lg bg-cyan-500 px-3 py-1 text-xs font-semibold text-white"
                              >
                                ذخیره
                              </button>
                              <button
                                onClick={() => {
                                  setEditing(null);
                                  setEditValue("");
                                }}
                                className="rounded-lg bg-white/10 px-3 py-1 text-xs"
                              >
                                انصراف
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="whitespace-pre-wrap break-words">{m.body}</p>
                            <div className="mt-0.5 flex items-center justify-between gap-3">
                              <div className="flex flex-wrap gap-2 text-[10px] opacity-0 transition group-hover:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => setReplyTo(m)}
                                  className="text-cyan-200/90 hover:text-white"
                                >
                                  پاسخ
                                </button>
                                {mine && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditing(m.id);
                                        setEditValue(m.body);
                                      }}
                                      className="text-slate-300 hover:text-white"
                                    >
                                      ویرایش
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteMessage(m.id)}
                                      className="text-red-300 hover:text-red-200"
                                    >
                                      حذف
                                    </button>
                                  </>
                                )}
                              </div>
                              <time className="shrink-0 text-[10px] text-white/45">{formatTime(m.createdAt)}</time>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* نوار ورودی شبیه تلگرام */}
              <form onSubmit={send} className="border-t border-white/5 bg-[#17212b] p-2">
                {error && <p className="mb-1 px-2 text-xs text-red-300">{error}</p>}
                {replyTo && (
                  <div className="mb-2 flex items-start gap-2 rounded-xl border-r-2 border-cyan-400 bg-[#0e1621] px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-cyan-300">پاسخ به @{replyTo.username}</span>
                      <p className="truncate text-slate-400">
                        {replyTo.body.slice(0, 70)}
                        {replyTo.body.length > 70 ? "…" : ""}
                      </p>
                    </div>
                    <button type="button" onClick={() => setReplyTo(null)} className="text-slate-400 hover:text-white">
                      ×
                    </button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    rows={1}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (!busy && value.trim()) (e.currentTarget.form as HTMLFormElement | null)?.requestSubmit();
                      }
                    }}
                    placeholder="پیام..."
                    className="max-h-32 min-h-[42px] flex-1 resize-none rounded-2xl border-0 bg-[#0e1621] px-4 py-2.5 text-sm leading-6 text-white outline-none placeholder:text-slate-500"
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    disabled={busy || !value.trim()}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cyan-600 text-white transition hover:bg-cyan-500 disabled:opacity-40"
                    aria-label="ارسال"
                    title="ارسال"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5 -rotate-90" fill="currentColor" aria-hidden>
                      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                    </svg>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}

      {/* دکمه — کنار دکمه پشتیبانی */}
      <div className="fixed bottom-5 left-[5.5rem] z-50">
        <button
          onClick={() => setOpen((o) => !o)}
          className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-cyan-600 to-blue-600 text-2xl text-white shadow-lg shadow-cyan-900/40 transition hover:scale-105"
          title="چت عمومی کاربران"
          aria-label="چت عمومی کاربران"
        >
          {open ? "×" : "👥"}
        </button>
      </div>
    </>
  );
}
