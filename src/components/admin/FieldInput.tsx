"use client";

import type { Field } from "@/lib/entities";
import { ImageField } from "./ImageField";

export function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  const str = value === undefined || value === null ? "" : String(value);
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-slate-300">
        {field.label} {field.required && <span className="text-orange-400">*</span>}
      </span>
      {field.type === "text" && <input className="inp" placeholder={field.placeholder} value={str} onChange={(e) => onChange(e.target.value)} />}
      {field.type === "number" && <input className="inp" type="number" dir="ltr" value={str} onChange={(e) => onChange(e.target.value)} />}
      {field.type === "textarea" && <textarea className="inp min-h-28" placeholder={field.placeholder} value={str} onChange={(e) => onChange(e.target.value)} />}
      {field.type === "select" && (
        <select className="inp" value={str} onChange={(e) => onChange(e.target.value)}>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
      {field.type === "image" && <ImageField value={str} onChange={onChange} />}
      {field.type === "bool" && (
        <button
          type="button"
          onClick={() => onChange(!value)}
          className={`flex h-8 w-14 items-center rounded-full p-1 transition ${value ? "justify-end bg-gradient-to-l from-violet-600 to-fuchsia-600" : "justify-start bg-white/15"}`}
        >
          <span className="h-6 w-6 rounded-full bg-white shadow" />
        </button>
      )}
      {field.hint && <span className="block text-xs text-slate-500">{field.hint}</span>}
    </label>
  );
}
