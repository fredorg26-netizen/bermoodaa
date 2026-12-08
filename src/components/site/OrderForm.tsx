"use client";

import { useState, type FormEvent } from "react";

type Plan = { id: number; title: string; price: string; icon: string };
export function OrderForm({ plans }: { plans: Plan[] }) {
  const [form, setForm] = useState({ name: "", contact: "", service: "", message: "", discountCode: "" });
  const [discount, setDiscount] = useState<{ valid: boolean; percent?: number; error?: string } | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function checkDiscount() {
    setDiscount(null);
    const res = await fetch("/api/discount", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: form.discountCode }) });
    const data = await res.json();
    setDiscount(data);
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setStatus("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ثبت سفارش ناموفق بود");
      setStatus("سفارش شما با موفقیت ثبت شد ✅");
      setForm({ name: "", contact: "", service: "", message: "", discountCode: "" }); setDiscount(null);
    } catch (e) { setStatus(e instanceof Error ? e.message : "خطا در ثبت سفارش"); }
    finally { setBusy(false); }
  }
  return <section id="order" className="px-5 py-20">
    <div className="mx-auto max-w-3xl">
      <div className="mb-10 text-center"><span className="text-sm text-violet-300">ثبت سفارش اختصاصی</span><h2 className="mt-3 text-3xl font-black text-white">فرم ثبت سفارش</h2><p className="mt-3 text-slate-400">پلن موردنظرت را انتخاب کن و اطلاعاتت را بفرست.</p></div>
      <form onSubmit={submit} className="glass space-y-4 rounded-3xl p-6 md:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <input className="inp" placeholder="نام شما *" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
          <input className="inp" placeholder="شماره تماس یا آیدی پیام‌رسان *" required value={form.contact} onChange={e=>setForm({...form,contact:e.target.value})}/>
        </div>
        <select className="inp" required value={form.service} onChange={e=>setForm({...form,service:e.target.value})}>
          <option value="">انتخاب پلن *</option>{plans.map(p=><option key={p.id} value={p.title}>{p.icon} {p.title} — {p.price}</option>)}
          <option value="سایر خدمات">سایر خدمات</option>
        </select>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <label className="mb-2 block text-sm text-slate-300">کد تخفیف (اختیاری)</label>
          <div className="flex gap-2"><input className="inp min-w-0 flex-1" placeholder="کد تخفیف" value={form.discountCode} onChange={e=>{setForm({...form,discountCode:e.target.value});setDiscount(null)}}/><button type="button" onClick={checkDiscount} disabled={!form.discountCode.trim()} className="btn-ghost px-4 text-sm">بررسی کد</button></div>
          {discount && <p className={`mt-2 text-sm ${discount.valid?"text-green-300":"text-red-300"}`}>{discount.valid?`کد معتبر است؛ ${discount.percent}٪ تخفیف` : discount.error}</p>}
        </div>
        <textarea className="inp min-h-32" placeholder="توضیحات تکمیلی سفارش (اختیاری)" value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/>
        <button disabled={busy} className="btn-primary w-full py-3.5 disabled:opacity-60">{busy?"در حال ثبت...":"ثبت سفارش 🚀"}</button>
        {status && <p className="rounded-xl bg-white/5 p-3 text-center text-sm text-slate-200">{status}</p>}
      </form>
    </div>
  </section>;
}
