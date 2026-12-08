"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";

type Plan = { id: number; title: string; price: string; icon: string };
type User = { id: number; username: string; messengerId: string };
type DiscountResult = { valid: boolean; percent?: number; error?: string };

function parsePrice(value: string): number | null {
  const normalized = value
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[٬،]/g, ",");
  const matches = normalized.match(/\d[\d,]*(?:\.\d+)?/g);
  if (!matches || matches.length !== 1) return null;
  const amount = Number(matches[0].replace(/,/g, ""));
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function formatAmount(amount: number): string {
  return `${Math.round(amount).toLocaleString("fa-IR")} تومان`;
}

export function OrderForm({ plans }: { plans: Plan[] }) {
  const [user,setUser]=useState<User|null>(null),[checking,setChecking]=useState(true);
  const [form,setForm]=useState({service:"",message:"",discountCode:""});
  const [discount,setDiscount]=useState<DiscountResult|null>(null);
  const [status,setStatus]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>{fetch("/api/auth/me",{cache:"no-store"}).then(r=>r.json()).then(d=>setUser(d.user||null)).catch(()=>{}).finally(()=>setChecking(false));},[]);

  const selectedPlan = useMemo(() => plans.find(p => p.title === form.service) ?? null, [plans, form.service]);
  const baseAmount = selectedPlan ? parsePrice(selectedPlan.price) : null;
  const finalAmount = baseAmount === null ? null : baseAmount * (1 - ((discount?.valid ? discount.percent ?? 0 : 0) / 100));

  async function checkDiscount(){
    setDiscount(null);
    const r=await fetch("/api/discount",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:form.discountCode})});
    const result = await r.json() as DiscountResult;
    setDiscount(result);
  }

  async function submit(e:FormEvent){
    e.preventDefault();
    if(!user){window.location.href="/account";return;}
    if(!form.message.trim()){setStatus("لطفاً توضیحات سفارش را وارد کنید.");return;}
    setBusy(true);setStatus("");
    try{
      const r=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"ثبت سفارش ناموفق بود");
      setStatus("سفارش شما با موفقیت ثبت شد ✅");
      setForm({service:"",message:"",discountCode:""});setDiscount(null);
    }catch(e){setStatus(e instanceof Error?e.message:"خطا در ثبت سفارش");}
    finally{setBusy(false);}
  }

  return <section id="order" className="px-5 py-20"><div className="mx-auto max-w-3xl"><div className="mb-10 text-center"><span className="text-sm text-violet-300">ثبت سفارش اختصاصی</span><h2 className="mt-3 text-3xl font-black text-white">فرم ثبت سفارش</h2><p className="mt-3 text-slate-400">برای ثبت سفارش ابتدا وارد حساب کاربری شوید.</p></div>
    {checking?<div className="glass rounded-3xl p-8 text-center text-slate-300">در حال بررسی حساب کاربری...</div>:!user?<div className="glass rounded-3xl p-8 text-center"><p className="mb-5 text-slate-200">برای ثبت سفارش باید وارد حساب کاربری شوید یا ثبت‌نام کنید.</p><a href="/account" className="btn-primary inline-block px-8 py-3">ورود / ثبت‌نام</a></div>:<><div className="mb-4 flex items-center justify-between rounded-2xl border border-green-400/20 bg-green-500/10 p-4"><div><p className="text-xs text-green-300">وارد شده‌اید</p><b className="text-white">{user.username}</b></div><button onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});setUser(null);}} className="text-sm text-slate-300 underline">خروج</button></div>
    <form onSubmit={submit} className="glass space-y-4 rounded-3xl p-6 md:p-8">
      <select className="inp" required value={form.service} onChange={e=>{setForm({...form,service:e.target.value});setDiscount(null);}}><option value="">انتخاب پلن *</option>{plans.map(p=><option key={p.id} value={p.title}>{p.icon} {p.title} — {p.price}</option>)}<option value="سایر خدمات">سایر خدمات</option></select>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <label className="mb-2 block text-sm text-slate-300">کد تخفیف (اختیاری)</label>
        <div className="flex gap-2"><input className="inp min-w-0 flex-1" placeholder="کد تخفیف" value={form.discountCode} onChange={e=>{setForm({...form,discountCode:e.target.value});setDiscount(null)}}/><button type="button" onClick={checkDiscount} disabled={!form.discountCode.trim()} className="btn-ghost px-4 text-sm">بررسی کد</button></div>
        {discount&&<p className={`mt-2 text-sm ${discount.valid?"text-green-300":"text-red-300"}`}>{discount.valid?`کد معتبر است؛ ${discount.percent}٪ تخفیف اعمال شد`:discount.error}</p>}
      </div>
      <div className="rounded-2xl border border-violet-400/20 bg-violet-500/10 p-4">
        <p className="text-sm text-slate-300">مبلغ نهایی سفارش</p>
        {form.service==="سایر خدمات"?<p className="mt-1 text-lg font-bold text-white">پس از بررسی درخواست اعلام می‌شود</p>:finalAmount!==null?<><p className="mt-1 text-2xl font-black text-white">{formatAmount(finalAmount)}</p>{discount?.valid&&baseAmount!==null&&<p className="mt-1 text-xs text-slate-400">مبلغ اولیه: {formatAmount(baseAmount)} — تخفیف: {discount.percent}٪</p>}</>:<p className="mt-1 text-sm text-amber-200">{selectedPlan?`قیمت پلن: ${selectedPlan.price} — مبلغ نهایی پس از بررسی اعلام می‌شود`:"ابتدا یک پلن انتخاب کنید."}</p>}
      </div>
      <div><label className="mb-2 block text-sm text-slate-300">توضیحات تکمیلی سفارش <span className="text-red-300">*</span></label><textarea required maxLength={3000} className="inp min-h-40 w-full resize-y" placeholder="توضیحات سفارش خود را وارد کنید..." value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/><p className="mt-1 text-xs text-slate-500">وارد کردن توضیحات برای ثبت سفارش الزامی است.</p></div>
      <button disabled={busy} className="btn-primary w-full py-3.5">{busy?"در حال ثبت...":"ثبت سفارش 🚀"}</button>{status&&<p className="rounded-xl bg-white/5 p-3 text-center text-sm text-slate-200">{status}</p>}
    </form></>}
  </div></section>;
}
