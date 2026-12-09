"use client";

import { useRef, useState } from "react";

const MAX_MB = 15;

export function FileField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");

  async function upload(file: File) {
    setErr("");
    if (file.size > MAX_MB * 1024 * 1024) return setErr(`حداکثر حجم فایل ${MAX_MB} مگابایت است`);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "file");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const j = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !j.url) throw new Error(j.error ?? "خطا در آپلود");
      onChange(j.url);
      setName(file.name);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطا");
    }
    setBusy(false);
    if (ref.current) ref.current.value = "";
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="inp" dir="ltr" placeholder="https://... یا فایل آپلود کنید" value={value} onChange={(e) => { onChange(e.target.value); setName(""); }} />
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="btn-ghost shrink-0 px-4 text-sm disabled:opacity-50">
          {busy ? "..." : "آپلود فایل"}
        </button>
        <input ref={ref} type="file" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </div>
      {err && <p className="text-xs text-red-400">{err}</p>}
      {value && (
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">
          <span>📎</span>
          <span className="min-w-0 flex-1 truncate" dir="ltr">{name || value}</span>
          <button type="button" onClick={() => { onChange(""); setName(""); }} className="text-red-300 hover:text-red-200">حذف</button>
        </div>
      )}
    </div>
  );
}
