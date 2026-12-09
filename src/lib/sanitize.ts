import type { EntityConfig } from "./entities";

export function sanitize(cfg: EntityConfig, body: Record<string, unknown>, partial: boolean) {
  const out: Record<string, string | number | boolean | Date | null> = {};
  for (const f of cfg.fields) {
    const has = f.name in body;
    if (!has) {
      if (!partial && f.required) throw new Error(`«${f.label}» الزامی است`);
      continue;
    }
    const raw = body[f.name];
    if (f.type === "number") {
      const n = Math.trunc(Number(raw));
      out[f.name] = Number.isFinite(n) ? n : 0;
      if (cfg.key === "discounts" && f.name === "percent" && (n < 1 || n > 100)) throw new Error("درصد تخفیف باید بین ۱ تا ۱۰۰ باشد");
      if (cfg.key === "discounts" && f.name === "capacity" && n < 0) throw new Error("ظرفیت نمی‌تواند منفی باشد");
    } else if (f.type === "datetime") {
      const s = String(raw ?? "").trim();
      if (!s) { out[f.name] = null; continue; }
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error(`«${f.label}» معتبر نیست`);
      out[f.name] = d;
    } else if (f.type === "bool") {
      out[f.name] = raw === true || raw === "true" || raw === 1;
    } else {
      const s = (cfg.key === "discounts" && f.name === "code" ? String(raw ?? "").trim().toUpperCase() : String(raw ?? "").trim()).slice(0, 10000);
      if (f.required && !s) throw new Error(`«${f.label}» الزامی است`);
      out[f.name] = s;
    }
  }
  return out;
}
