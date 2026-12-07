"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { settingGroups } from "@/lib/entities";
import { FieldInput } from "./FieldInput";

export function SettingsEditor() {
  const [data, setData] = useState<Record<string, string> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { settings: Record<string, string> }) => setData(j.settings));
  }, []);

  async function save() {
    if (!data) return;
    setSaving(true);
    await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  }

  if (!data) return <div className="py-20 text-center text-slate-500">در حال بارگذاری...</div>;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-extrabold text-white">⚙️ تنظیمات سایت</h2>
        <button onClick={save} disabled={saving} className="btn-primary px-7 py-2.5 text-sm disabled:opacity-60">
          {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
        </button>
      </div>
      <div className="space-y-6">
        {settingGroups.map((g) => (
          <div key={g.title} className="glass rounded-3xl p-6">
            <h3 className="mb-5 font-bold text-violet-300">{g.title}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {g.fields.map((f) => (
                <div key={f.name} className={f.type === "textarea" || f.type === "image" ? "md:col-span-2" : ""}>
                  <FieldInput field={f} value={data[f.name]} onChange={(v) => setData({ ...data, [f.name]: String(v ?? "") })} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <AnimatePresence>
        {saved && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-green-500 px-6 py-2.5 text-sm font-semibold text-white shadow-xl">
            ✅ تنظیمات ذخیره شد
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
