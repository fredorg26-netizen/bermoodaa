"use client";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { imageToDataUrl } from "@/lib/client-image";

type ChatMessage = { id: number; sender: string; body: string; hasImage: boolean; createdAt: string };
const READ_KEY = "bermooda_support_last_seen_admin_id";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [value, setValue] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastSeen, setLastSeen] = useState(0);
  const [authChecked, setAuthChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [blocked, setBlocked] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { const on = () => setOpen(true); window.addEventListener("open-support-chat", on); return () => window.removeEventListener("open-support-chat", on); }, []);
  useEffect(() => { const n = Number(localStorage.getItem(READ_KEY) || 0); setLastSeen(Number.isFinite(n) ? n : 0); }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (active) { setLoggedIn(Boolean(d?.user)); setAuthChecked(true); } })
      .catch(() => { if (active) { setLoggedIn(false); setAuthChecked(true); } });
    return () => { active = false; };
  }, []);
  const load = useCallback(async () => {
    if (!loggedIn) return;
    try {
      const r = await fetch("/api/support", { cache: "no-store", credentials: "same-origin" });
      if (r.ok) {
        const j = await r.json();
        setMessages(j.messages || []);
        setBlocked(Boolean(j.blocked));
      }
      else if (r.status === 401) setLoggedIn(false);
      else setError("دریافت پیام‌ها ناموفق بود؛ دوباره تلاش کنید.");
    } catch { setError("ارتباط با پشتیبانی برقرار نشد."); }
  }, [loggedIn]);
  useEffect(() => { if (!loggedIn) return; load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load, loggedIn]);
  const unread = messages.filter((m) => m.sender === "admin" && m.id > lastSeen).length;
  useEffect(() => {
    if (!open) return;
    const newest = messages.reduce((n, m) => (m.sender === "admin" ? Math.max(n, m.id) : n), lastSeen);
    if (newest > lastSeen) { setLastSeen(newest); localStorage.setItem(READ_KEY, String(newest)); }
  }, [open, messages, lastSeen]);
  useEffect(() => { if (open) bottomRef.current?.scrollIntoView({ block: "end" }); }, [open, messages.length]);

  async function pickImage(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setError("");
    try { setImage(await imageToDataUrl(f)); } catch (err) { setError(err instanceof Error ? err.message : "انتخاب تصویر ناموفق بود"); }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    if ((!value.trim() && !image) || !loggedIn) return;
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/support", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: value, image }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "ارسال پیام ناموفق بود");
      setValue(""); setImage(""); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "ارسال پیام ناموفق بود"); } finally { setBusy(false); }
  }
  async function saveEdit(id: number, hasImage: boolean) {
    const message = editValue.trim();
    if (!message && !hasImage) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/support/${id}`, { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "ویرایش پیام انجام نشد");
      setEditing(null); setEditValue(""); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "ویرایش پیام انجام نشد"); } finally { setBusy(false); }
  }
  async function deleteMessage(id: number) {
    if (!window.confirm("این پیام حذف شود؟")) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/support/${id}`, { method: "DELETE", credentials: "same-origin" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "حذف پیام انجام نشد");
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "حذف پیام انجام نشد"); } finally { setBusy(false); }
  }

  return (
    <div className="fixed bottom-5 left-5 z-50">
      {open && (
        <div className="mb-3 flex h-[min(76vh,620px)] w-[min(94vw,400px)] flex-col overflow-hidden rounded-3xl border border-violet-400/30 bg-[#0d0b1a] shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between bg-gradient-to-l from-violet-700 to-fuchsia-700 p-4">
            <div><b className="text-white">چت با پشتیبانی</b><p className="text-xs text-violet-100">پاسخ‌گویی از طریق سایت</p></div>
            <button onClick={() => setOpen(false)} className="text-xl text-white">×</button>
          </div>
          {!authChecked ? (
            <div className="grid flex-1 place-items-center p-6 text-sm text-slate-300">در حال بررسی حساب کاربری...</div>
          ) : !loggedIn ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="leading-7 text-slate-200">برای ارسال و مشاهده پیام‌های پشتیبانی، ابتدا وارد حساب کاربری خود شوید یا ثبت‌نام کنید.</p>
              <a href="/account" className="btn-primary px-6 py-3">ورود / ثبت‌نام</a>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 && <p className="py-8 text-center text-sm text-slate-400">سلام! پیام خود را برای پشتیبانی بنویسید.</p>}
                {messages.map((m) => (
                  <div key={m.id} className={`max-w-[90%] rounded-2xl p-3 text-sm leading-6 text-white ${m.sender === "admin" ? "ml-auto border border-white/15 bg-black" : "mr-auto bg-violet-600"}`}>
                    {m.hasImage && (
                      <a href={`/api/support/image/${m.id}`} target="_blank" rel="noopener noreferrer" className="mb-2 block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/api/support/image/${m.id}`} alt="تصویر پیوست" className="max-h-60 w-full rounded-xl object-cover" loading="lazy" />
                      </a>
                    )}
                    {editing === m.id ? (
                      <div className="space-y-2">
                        <textarea rows={3} autoFocus className="w-full min-h-20 rounded-xl border border-white/20 bg-black/30 p-2 text-sm text-white outline-none" value={editValue} onChange={(e) => setEditValue(e.target.value)} />
                        <div className="flex gap-2">
                          <button disabled={busy || (!editValue.trim() && !m.hasImage)} onClick={() => saveEdit(m.id, m.hasImage)} className="rounded-lg bg-white/90 px-3 py-1 text-xs text-violet-800">ذخیره</button>
                          <button onClick={() => { setEditing(null); setEditValue(""); }} className="rounded-lg bg-white/15 px-3 py-1 text-xs">انصراف</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                        {m.sender === "user" && (
                          <div className="mt-2 flex gap-3 text-[11px] text-violet-100">
                            <button onClick={() => { setEditing(m.id); setEditValue(m.body); }}>ویرایش</button>
                            <button onClick={() => deleteMessage(m.id)} className="text-red-200">حذف</button>
                          </div>
                        )}
                      </>
                    )}
                    <time className="mt-1 block text-[10px] opacity-60">{new Date(m.createdAt).toLocaleString("fa-IR")}</time>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={send} className="space-y-2 border-t border-white/10 p-3">
                {error && <p className="text-xs text-red-300">{error}</p>}
                {blocked && (
                  <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs leading-6 text-red-200">
                    حساب شما برای ارسال پیام به پشتیبانی مسدود شده است. همچنان می‌توانید پیام‌های قبلی را ببینید.
                  </p>
                )}
                {image && (
                  <div className="relative inline-block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt="پیش‌نمایش" className="h-20 w-20 rounded-xl border border-white/20 object-cover" />
                    <button type="button" onClick={() => setImage("")} aria-label="حذف تصویر" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-red-600 text-xs text-white">×</button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <input ref={fileRef} type="file" accept="image/*,.heic,.heif" hidden onChange={pickImage} />
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={busy || blocked} aria-label="ارسال عکس" title="ارسال عکس" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-xl hover:bg-white/10 disabled:opacity-50">📎</button>
                  <textarea rows={5} wrap="soft" disabled={blocked} className="inp min-h-36 min-w-0 flex-1 resize-y whitespace-pre-wrap break-words text-sm leading-7 disabled:opacity-60" placeholder={blocked ? "ارسال پیام غیرفعال است" : "پیام خود را اینجا بنویسید..."} value={value} onChange={(e) => setValue(e.target.value)} />
                  <button disabled={busy || blocked || (!value.trim() && !image)} className="btn-primary h-11 shrink-0 px-4 disabled:opacity-50">ارسال</button>
                </div>
              </form>
            </>
          )}
        </div>
      )}
      <button onClick={() => setOpen((v) => !v)} aria-label="چت با پشتیبانی" className="animate-pulse-glow relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-2xl text-white shadow-xl">
        {open ? "×" : "💬"}
        {!open && unread > 0 && <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full border-2 border-[#07060f] bg-red-600 px-1 text-xs font-bold text-white">{unread > 99 ? "۹۹+" : unread.toLocaleString("fa-IR")}</span>}
      </button>
    </div>
  );
}
