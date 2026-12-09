"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import type { EntityConfig } from "@/lib/entities";
import { FieldInput } from "./FieldInput";

type Row = Record<string, unknown> & { id: number };

function defaults(cfg: EntityConfig): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  for (const f of cfg.fields) {
    if (f.type === "bool") d[f.name] = f.name === "visible" || f.name === "active";
    else if (f.type === "number") d[f.name] = 0;
    else if (f.type === "select") d[f.name] = f.options?.[0]?.value ?? "";
    else d[f.name] = "";
  }
  return d;
}

export function EntityManager({ cfg, onChanged }: { cfg: EntityConfig; onChanged?: () => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{ id: number | null; data: Record<string, unknown> } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/entity/${cfg.key}`, { cache: "no-store" });
    if (res.ok) setRows(((await res.json()) as { rows: Row[] }).rows);
    setLoading(false);
  }, [cfg.key]);

  useEffect(() => {
    load();
  }, [load]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    setError("");
    const url = editing.id ? `/api/admin/entity/${cfg.key}/${editing.id}` : `/api/admin/entity/${cfg.key}`;
    const res = await fetch(url, {
      method: editing.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing.data),
    });
    const j = (await res.json()) as { error?: string };
    setSaving(false);
    if (!res.ok) return setError(j.error ?? "خطا در ذخیره");
    setEditing(null);
    flash("✅ ذخیره شد");
    await load();
    onChanged?.();
  }

  async function remove(id: number) {
    if (!confirm("آیا از حذف این مورد مطمئن هستید؟")) return;
    await fetch(`/api/admin/entity/${cfg.key}/${id}`, { method: "DELETE" });
    flash("🗑️ حذف شد");
    await load();
    onChanged?.();
  }

  async function toggle(row: Row, name: string) {
    await fetch(`/api/admin/entity/${cfg.key}/${row.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [name]: !row[name] }),
    });
    await load();
    onChanged?.();
  }

  const isMsg = cfg.key === "messages";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-white">
          {cfg.icon} {cfg.label}
          <span className="mr-3 rounded-full bg-white/10 px-3 py-0.5 text-sm font-normal text-slate-300">{rows.length.toLocaleString("fa-IR")}</span>
        </h2>
        {!cfg.readOnlyCreate && (
          <button onClick={() => { setError(""); setEditing({ id: null, data: defaults(cfg) }); }} className="btn-primary px-6 py-2.5 text-sm">
            + افزودن {cfg.singular}
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500">در حال بارگذاری...</div>
      ) : rows.length === 0 ? (
        <div className="glass rounded-3xl py-20 text-center text-slate-400">
          هنوز موردی ثبت نشده است.
        </div>
      ) : (
        <div className="grid gap-3">
          <AnimatePresence initial={false}>
            {rows.map((r) => {
              const hidden = r.visible === false;
              const unread = isMsg && r.read === false;
              return (
                <motion.div
                  layout
                  key={r.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: hidden ? 0.5 : 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`glass flex flex-wrap items-center gap-4 rounded-2xl p-4 ${unread ? "border-orange-400/60" : ""}`}
                >
                  {typeof r.imageUrl === "string" && r.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.imageUrl} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  )}
                  {typeof r.icon === "string" && r.icon && <span className="text-3xl">{r.icon}</span>}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-white">
                      {unread && <span className="ml-2 rounded-full bg-orange-500 px-2 py-0.5 text-[10px]">جدید</span>}
                      {String(r[cfg.titleField] ?? "")}
                    </div>
                    {cfg.subtitleField && (
                      <div className="mt-0.5 line-clamp-2 text-sm text-slate-400">{String(r[cfg.subtitleField] ?? "")}</div>
                    )}
                    {cfg.key === "projects" && (
                      <div className="mt-1 text-xs text-slate-500">
                        {r.link ? "🔗 لینک" : ""}{r.link && r.fileUrl ? " · " : ""}{r.fileUrl ? "📎 فایل" : ""}
                      </div>
                    )}
                    {cfg.key === "discounts" && (
                      <div className="mt-1 text-xs text-slate-500">
                        ظرفیت: {Number(r.capacity) === 0 ? "نامحدود" : Number(r.capacity).toLocaleString("fa-IR")} · استفاده‌شده: {Number(r.used ?? 0).toLocaleString("fa-IR")} · {r.active ? "فعال" : "غیرفعال"} · انقضا: {r.expiresAt ? new Date(String(r.expiresAt)).toLocaleString("fa-IR") : "بدون انقضا"}{r.expiresAt && new Date(String(r.expiresAt)) <= new Date() ? " (منقضی‌شده)" : ""}
                      </div>
                    )}
                    {isMsg && (
                      <div className="mt-1 space-y-0.5 text-xs text-slate-500">
                        <div>📞 {String(r.contact)} {r.service ? `• 🛒 ${String(r.service)}` : ""}</div>
                        <div>🕐 {new Date(String(r.createdAt)).toLocaleString("fa-IR")}</div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {"visible" in r && (
                      <button onClick={() => toggle(r, "visible")} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20">
                        {r.visible ? "👁️ نمایش" : "🙈 مخفی"}
                      </button>
                    )}
                    {isMsg && (
                      <button onClick={() => toggle(r, "read")} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20">
                        {r.read ? "خوانده شده ✓" : "علامت خوانده"}
                      </button>
                    )}
                    <button onClick={() => { setError(""); setEditing({ id: r.id, data: { ...r } }); }} className="rounded-lg bg-violet-600/30 px-3 py-1.5 text-xs text-violet-200 hover:bg-violet-600/50">
                      ✏️ {isMsg ? "مشاهده" : "ویرایش"}
                    </button>
                    <button onClick={() => remove(r.id)} className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/40">
                      🗑️
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setEditing(null)}>
            <motion.div
              initial={{ scale: 0.92, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/10 bg-[#0e0c1d] p-6"
            >
              <h3 className="mb-5 text-xl font-bold text-white">
                {editing.id ? `ویرایش ${cfg.singular}` : `افزودن ${cfg.singular}`}
              </h3>
              <div className="space-y-4">
                {cfg.fields.map((f) => (
                  <FieldInput key={f.name} field={f} value={editing.data[f.name]} onChange={(v) => setEditing({ ...editing, data: { ...editing.data, [f.name]: v } })} />
                ))}
              </div>
              {error && <p className="mt-4 rounded-xl bg-red-500/15 p-2.5 text-center text-sm text-red-300">{error}</p>}
              <div className="mt-6 flex gap-3">
                <button onClick={save} disabled={saving} className="btn-primary flex-1 py-3 disabled:opacity-60">
                  {saving ? "در حال ذخیره..." : "ذخیره"}
                </button>
                <button onClick={() => setEditing(null)} className="btn-ghost px-6 py-3">
                  انصراف
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-green-500 px-6 py-2.5 text-sm font-semibold text-white shadow-xl">
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
