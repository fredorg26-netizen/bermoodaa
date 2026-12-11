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
  const [lastSeen, setLastSeen] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const READ_KEY = "bermooda_public_chat_last_seen_id";

  useEffect(() => {
    const n = Number(localStorage.getItem(READ_KEY) || 0);
    setLastSeen(Number.isFinite(n) ? n : 0);
  }, []);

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

  // poll even when closed so badge updates
  useEffect(() => {
    if (!loggedIn) return;
    load();
    const t = setInterval(load, open ? 4000 : 8000);
    return () => clearInterval(t);
  }, [load, loggedIn, open]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [open, messages.length]);

  useEffect(() => {
    if (!open || !messages.length) return;
    const newest = messages.reduce((n, m) => Math.max(n, m.id), lastSeen);
    if (newest > lastSeen) {
      setLastSeen(newest);
      localStorage.setItem(READ_KEY, String(newest));
    }
  }, [open, messages, lastSeen]);

  const myId = me?.id;
  const unread = messages.filter((m) => m.id > lastSeen && (!myId || m.userId !== myId)).length;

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
    <div className="fixed bottom-5 left-[5.5rem] z-50">
      {open && (
        <div className="absolute bottom-16 left-0 mb-0 flex h-[min(76vh,620px)] w-[min(calc(100vw-1.5rem),400px)] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-3xl border border-cyan-400/30 bg-[#0d0b1a] shadow-2xl shadow-black/50 max-sm:left-[-4.25rem]">
          <div className="flex items-center justify-between bg-gradient-to-l from-cyan-700 to-blue-700 p-4">
            <div>
              <b className="text-white">چت عمومی کاربران</b>
              <p className="text-xs text-cyan-100">گفت‌وگو با سایر کاربران ثبت‌نام‌شده</p>
            </div>
            <button onClick={() => setOpen(false)} className="text-xl text-white" aria-label="بستن">
              ×
            </button>
          </div>
          {!authChecked ? (
            <div className="grid flex-1 place-items-center p-6 text-sm text-slate-300">در حال بررسی حساب کاربری...</div>
          ) : !loggedIn ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="leading-7 text-slate-200">برای شرکت در چت عمومی ابتدا وارد حساب کاربری شوید یا ثبت‌نام کنید.</p>
              <a href="/account" className="btn-primary px-6 py-3">
                ورود / ثبت‌نام
              </a>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-400">هنوز پیامی در چت عمومی نیست. اولین نفر باشید!</p>
                )}
                {messages.map((m) => {
                  const mine = me && m.userId === me.id;
                  return (
                    <div
                      key={m.id}
                      className={`max-w-[92%] rounded-2xl p-3 text-sm leading-6 text-white ${
                        mine ? "mr-auto bg-cyan-700" : "ml-auto border border-white/15 bg-white/5"
                      }`}
                    >
                      {!mine && <p className="mb-1 text-[11px] font-semibold text-cyan-200">@{m.username}</p>}
                      {m.replyTo && (
                        <div className="mb-2 rounded-xl border border-white/15 bg-black/25 px-2 py-1.5 text-[11px] text-slate-300">
                          <span className="text-cyan-200">پاسخ به @{m.replyTo.username}: </span>
                          {m.replyTo.body.slice(0, 80)}
                          {m.replyTo.body.length > 80 ? "…" : ""}
                        </div>
                      )}
                      {editing === m.id ? (
                        <div className="space-y-2">
                          <textarea
                            rows={3}
                            autoFocus
                            className="w-full min-h-20 rounded-xl border border-white/20 bg-black/30 p-2 text-sm text-white outline-none"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <button
                              disabled={busy || !editValue.trim()}
                              onClick={() => saveEdit(m.id)}
                              className="rounded-lg bg-white/90 px-3 py-1 text-xs text-cyan-900"
                            >
                              ذخیره
                            </button>
                            <button
                              onClick={() => {
                                setEditing(null);
                                setEditValue("");
                              }}
                              className="rounded-lg bg-white/15 px-3 py-1 text-xs"
                            >
                              انصراف
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-cyan-100/90">
                            <button onClick={() => setReplyTo(m)}>پاسخ</button>
                            {mine && (
                              <>
                                <button
                                  onClick={() => {
                                    setEditing(m.id);
                                    setEditValue(m.body);
                                  }}
                                >
                                  ویرایش
                                </button>
                                <button onClick={() => deleteMessage(m.id)} className="text-red-200">
                                  حذف
                                </button>
                              </>
                            )}
                          </div>
                        </>
                      )}
                      <time className="mt-1 block text-[10px] opacity-60">
                        {new Date(m.createdAt).toLocaleString("fa-IR")}
                      </time>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={send} className="space-y-2 border-t border-white/10 p-3">
                {error && <p className="text-xs text-red-300">{error}</p>}
                {replyTo && (
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
                    <div>
                      <span className="font-semibold">پاسخ به @{replyTo.username}: </span>
                      {replyTo.body.slice(0, 60)}
                      {replyTo.body.length > 60 ? "…" : ""}
                    </div>
                    <button type="button" onClick={() => setReplyTo(null)} className="text-white">
                      ×
                    </button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="پیام خود را بنویسید..."
                    className="inp min-h-[44px] flex-1 resize-none py-2 text-sm"
                    maxLength={2000}
                  />
                  <button disabled={busy || !value.trim()} className="btn-primary shrink-0 px-4 py-2 text-sm disabled:opacity-50">
                    ارسال
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-cyan-600 to-blue-600 text-2xl text-white shadow-lg shadow-cyan-900/40 transition hover:scale-105"
        title="چت عمومی کاربران"
        aria-label="چت عمومی کاربران"
      >
        {open ? "×" : "👥"}
        {!open && unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full border-2 border-[#07060f] bg-red-600 px-1 text-xs font-bold text-white">
            {unread > 99 ? "۹۹+" : unread.toLocaleString("fa-IR")}
          </span>
        )}
      </button>
    </div>
  );
}
