"use client";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { imageToDataUrl } from "@/lib/client-image";

type Conversation = { conversationId: string; userId: number | null; name: string; messengerId: string; lastMessage: string; createdAt: string; unread: number };
type Msg = { id: number; sender: string; body: string; hasImage: boolean; createdAt: string };
type UserLite = { id: number; username: string; messengerId: string };

export function SupportInbox({ initialConversation = "" }: { initialConversation?: string }) {
  const [items, setItems] = useState<Conversation[]>([]);
  const [users, setUsers] = useState<UserLite[]>([]);
  const [active, setActive] = useState(initialConversation);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [reply, setReply] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/support", { cache: "no-store" });
    if (r.ok) setItems(((await r.json()) as { conversations: Conversation[] }).conversations || []);
  }, []);
  const loadChat = useCallback(async (id: string) => {
    const r = await fetch(`/api/admin/support/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (r.ok) {
      const d = (await r.json()) as { messages: Msg[]; blocked?: boolean };
      setMessages(d.messages || []);
      setBlocked(Boolean(d.blocked));
    }
  }, []);
  useEffect(() => { fetch("/api/admin/users", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => setUsers(d?.users || [])).catch(() => {}); }, []);
  useEffect(() => {
    load();
    if (active) loadChat(active);
    const t = setInterval(() => { load(); if (active) loadChat(active); }, 5000);
    return () => clearInterval(t);
  }, [load, loadChat, active]);

  const conv = items.find((c) => c.conversationId === active);
  const uid = /^u-(\d+)$/.exec(active)?.[1];
  const profile = users.find((u) => String(u.id) === uid);
  const title = profile?.username ?? conv?.name ?? "کاربر سایت";
  const messengerId = profile?.messengerId ?? conv?.messengerId ?? "";
  const canBlock = Boolean(uid);

  async function pickImage(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setError("");
    try { setImage(await imageToDataUrl(f)); } catch (err) { setError(err instanceof Error ? err.message : "انتخاب تصویر ناموفق بود"); }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    if (!active || (!reply.trim() && !image)) return;
    setBusy(true); setError("");
    const r = await fetch("/api/admin/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: active, message: reply, image }) });
    setBusy(false);
    if (r.ok) { setReply(""); setImage(""); loadChat(active); load(); }
    else setError(((await r.json().catch(() => ({}))) as { error?: string }).error || "ارسال پاسخ ناموفق بود.");
  }
  async function saveEdit(id: number, hasImage: boolean) {
    if (!active || (!editValue.trim() && !hasImage)) return;
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/admin/support/${encodeURIComponent(active)}/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: editValue }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "ویرایش انجام نشد");
      setEditing(null); setEditValue(""); await loadChat(active); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "ویرایش انجام نشد"); } finally { setBusy(false); }
  }
  async function deleteMessage(id: number) {
    if (!active || !window.confirm("این پیام برای همیشه حذف شود؟")) return;
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/admin/support/${encodeURIComponent(active)}/${id}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "حذف انجام نشد");
      await loadChat(active); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "حذف انجام نشد"); } finally { setBusy(false); }
  }
  async function toggleBlock() {
    if (!active || !canBlock) return;
    const next = !blocked;
    const label = next ? "مسدود کردن این کاربر؟ دیگر نمی‌تواند به پشتیبانی پیام بفرستد." : "رفع مسدودیت این کاربر؟";
    if (!window.confirm(label)) return;
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/admin/support/${encodeURIComponent(active)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocked: next }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "تغییر وضعیت مسدودیت انجام نشد");
      setBlocked(Boolean(d.blocked));
    } catch (err) {
      setError(err instanceof Error ? err.message : "تغییر وضعیت مسدودیت انجام نشد");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h2 className="mb-6 text-2xl font-extrabold text-white">💬 گفت‌وگوهای پشتیبانی</h2>
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <div className="glass max-h-[70vh] space-y-2 overflow-y-auto rounded-2xl p-3">
          {items.length === 0 && <p className="p-5 text-center text-slate-400">هنوز گفت‌وگویی ثبت نشده است.</p>}
          {items.map((c) => (
            <button key={c.conversationId} onClick={() => { setActive(c.conversationId); setEditing(null); setMessages([]); setBlocked(false); }} className={`w-full rounded-xl p-3 text-right ${active === c.conversationId ? "bg-violet-600/30" : "bg-white/5 hover:bg-white/10"}`}>
              <b className="block text-sm text-white">{c.name} {c.unread > 0 && <span className="mr-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px]">{c.unread} جدید</span>}</b>
              <span className="mt-1 block truncate text-xs text-slate-400">{c.lastMessage}</span>
              <span className="mt-1 block text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleString("fa-IR")}</span>
            </button>
          ))}
        </div>
        <div className="glass flex min-h-[420px] flex-col rounded-2xl p-4">
          {!active ? (
            <p className="m-auto text-slate-400">یک گفت‌وگو را انتخاب کنید.</p>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <b className="text-white">{title}</b>
                  {blocked && <span className="mr-2 rounded-full bg-red-500/20 px-2 py-0.5 text-[11px] text-red-300">مسدود</span>}
                  {messengerId && <span className="mt-1 block text-xs text-slate-400">آیدی: <span dir="ltr" className="text-slate-200">{messengerId}</span></span>}
                </div>
                {canBlock && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={toggleBlock}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                      blocked
                        ? "bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                        : "bg-red-500/20 text-red-200 hover:bg-red-500/30"
                    }`}
                  >
                    {blocked ? "رفع مسدودیت" : "مسدود کردن کاربر"}
                  </button>
                )}
              </div>
              <div className="max-h-[50vh] flex-1 space-y-3 overflow-y-auto pb-4">
                {error && <p className="text-xs text-red-300">{error}</p>}
                {blocked && <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">این کاربر مسدود است و نمی‌تواند پیام جدید به پشتیبانی ارسال کند.</p>}
                {messages.length === 0 && <p className="py-8 text-center text-sm text-slate-400">هنوز پیامی نیست؛ اولین پیام را برای این کاربر بفرستید.</p>}
                {messages.map((m) => (
                  <div key={m.id} className={`max-w-[90%] rounded-2xl p-3 text-sm leading-6 text-white ${m.sender === "admin" ? "mr-auto border border-white/15 bg-black" : "ml-auto bg-violet-600"}`}>
                    {m.hasImage && (
                      <a href={`/api/support/image/${m.id}`} target="_blank" rel="noopener noreferrer" className="mb-2 block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/api/support/image/${m.id}`} alt="تصویر پیوست" className="max-h-60 rounded-xl object-cover" loading="lazy" />
                      </a>
                    )}
                    {editing === m.id ? (
                      <div className="space-y-2">
                        <textarea rows={3} className="w-full min-h-20 rounded-xl border border-white/20 bg-black/30 p-2 text-sm text-white outline-none" value={editValue} onChange={(e) => setEditValue(e.target.value)} />
                        <div className="flex gap-2">
                          <button disabled={busy || (!editValue.trim() && !m.hasImage)} onClick={() => saveEdit(m.id, m.hasImage)} className="rounded-lg bg-white/90 px-3 py-1 text-xs text-violet-800">ذخیره</button>
                          <button onClick={() => setEditing(null)} className="rounded-lg bg-white/15 px-3 py-1 text-xs">انصراف</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                        <div className="mt-2 flex gap-3 text-[11px] text-violet-100">
                          <button onClick={() => { setEditing(m.id); setEditValue(m.body); }}>ویرایش</button>
                          <button onClick={() => deleteMessage(m.id)} className="text-red-200">حذف</button>
                        </div>
                      </>
                    )}
                    <time className="mt-1 block text-[10px] opacity-60">{new Date(m.createdAt).toLocaleString("fa-IR")}</time>
                  </div>
                ))}
              </div>
              <form onSubmit={send} className="space-y-2 border-t border-white/10 pt-3">
                {image && (
                  <div className="relative inline-block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt="پیش‌نمایش" className="h-20 w-20 rounded-xl border border-white/20 object-cover" />
                    <button type="button" onClick={() => setImage("")} aria-label="حذف تصویر" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-red-600 text-xs text-white">×</button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <input ref={fileRef} type="file" accept="image/*,.heic,.heif" hidden onChange={pickImage} />
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} title="ارسال عکس" aria-label="ارسال عکس" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-xl hover:bg-white/10">📎</button>
                  <textarea rows={3} className="inp min-h-24 min-w-0 flex-1 resize-y whitespace-pre-wrap break-words leading-6" placeholder="پاسخ به کاربر..." value={reply} onChange={(e) => setReply(e.target.value)} />
                  <button disabled={busy || (!reply.trim() && !image)} className="btn-primary h-11 shrink-0 px-5">ارسال</button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
