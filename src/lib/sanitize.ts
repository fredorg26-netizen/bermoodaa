import type { EntityConfig } from "./entities";

export function sanitize(cfg: EntityConfig, body: Record<string, unknown>, partial: boolean) {
  const out: Record<string, string | number | boolean> = {};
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
    } else if (f.type === "bool") {
      out[f.name] = raw === true || raw === "true" || raw === 1;
    } else {
      const s = String(raw ?? "").trim().slice(0, 10000);
      if (f.required && !s) throw new Error(`«${f.label}» الزامی است`);
      out[f.name] = s;
    }
  }
  return out;
}
