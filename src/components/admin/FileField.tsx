"use client";

import { useRef, useState } from "react";

export function FileField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "file");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const j = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !j.url) throw new Error(j.error ?? "خطا در آپلود");
      onChange(j.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطا");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="inp" dir="ltr" placeholder="https://... یا آپلود فایل" value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="btn-ghost shrink-0 px-4 text-sm disabled:opacity-50">
          {busy ? "..." : "آپلود"}
        </button>
        {value && (
          <button type="button" onClick={() => onChange("")} className="btn-ghost shrink-0 px-3 text-xs text-red-300">
            حذف
          </button>
        )}
        <input ref={ref} type="file" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </div>
      {err && <p className="text-xs text-red-400">{err}</p>}
      {value && (
        <a href={value} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-violet-200 hover:bg-white/10">
          📎 مشاهده / دانلود فایل
        </a>
      )}
    </div>
  );
}
