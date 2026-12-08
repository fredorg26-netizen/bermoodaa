"use client";
import { useState, type FormEvent } from "react";

export function AccountPage() {
  const [mode,setMode]=useState<"register"|"login"|"recovery">("register");
  const [auth,setAuth]=useState({username:"",password:"",messengerId:"",token:""});
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const [recoveryToken,setRecoveryToken]=useState(""); const [copied,setCopied]=useState(false);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{
    const register=mode==="register"; const body=register?auth:mode==="recovery"?{mode:"recovery",token:auth.token}:{username:auth.username,password:auth.password};
    const r=await fetch(register?"/api/auth/register":"/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const d=await r.json(); if(!r.ok)throw new Error(d.error||"عملیات ناموفق بود");
    if(register && d.recoveryToken){setRecoveryToken(d.recoveryToken);return;}
    window.location.href="/#order";
  }catch(e){setError(e instanceof Error?e.message:"خطا در ارتباط");}finally{setBusy(false);}}
  async function copyToken(){await navigator.clipboard.writeText(recoveryToken);setCopied(true);}
  if(recoveryToken)return <main className="grid min-h-screen place-items-center px-5 py-12"><section className="glass w-full max-w-xl rounded-3xl p-6 text-center md:p-10"><span className="text-sm font-semibold text-green-300">مرحله آخر ثبت‌نام</span><h1 className="mt-3 text-3xl font-black text-white">حساب شما ساخته شد!</h1><p className="mt-4 leading-8 text-slate-300">این توکن تنها راه بازیابی حساب شماست. آن را همین حالا کپی کنید و در جای مطمئن نگهداری کنید. این توکن فقط همین یک‌بار نمایش داده می‌شود.</p><code dir="ltr" className="mt-6 block break-all rounded-xl bg-black/40 p-4 text-lg tracking-wider text-amber-200">{recoveryToken}</code><button onClick={copyToken} className="btn-primary mt-4 w-full py-3">{copied?"کپی شد ✓":"کپی توکن"}</button><a href="/#order" className="btn-ghost mt-3 block py-3">رفتن به صفحه سفارش</a></section></main>;
  return <main className="grid min-h-screen place-items-center px-5 py-12"><section className="glass w-full max-w-lg rounded-3xl p-6 md:p-8"><a href="/" className="text-sm text-violet-300">← بازگشت به سایت</a><div className="mb-7 mt-5 text-center"><h1 className="text-3xl font-black text-white">حساب کاربری</h1><p className="mt-2 text-sm text-slate-400">برای ثبت سفارش وارد شوید یا ثبت‌نام کنید.</p></div><div className="mb-5 flex flex-wrap gap-2"><button type="button" onClick={()=>{setMode("register");setError("")}} className={`rounded-xl px-4 py-2 text-sm ${mode==="register"?"bg-violet-600 text-white":"bg-white/5 text-slate-300"}`}>ثبت‌نام</button><button type="button" onClick={()=>{setMode("login");setError("")}} className={`rounded-xl px-4 py-2 text-sm ${mode==="login"?"bg-violet-600 text-white":"bg-white/5 text-slate-300"}`}>ورود</button><button type="button" onClick={()=>{setMode("recovery");setError("")}} className={`rounded-xl px-4 py-2 text-sm ${mode==="recovery"?"bg-violet-600 text-white":"bg-white/5 text-slate-300"}`}>فراموشی رمز عبور</button></div><form onSubmit={submit} className="space-y-4">
    {mode!=="recovery"&&<input className="inp" placeholder="نام کاربری" required minLength={3} value={auth.username} onChange={e=>setAuth({...auth,username:e.target.value})}/>}
    {mode==="register"&&<><input className="inp" type="password" placeholder="رمز عبور (حداقل ۴ رقم)" required minLength={4} pattern="[0-9]{4,}" inputMode="numeric" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/><p className="-mt-2 text-xs leading-6 text-amber-300">⚠️ رمز عبور خود را فراموش نکنید.</p><input className="inp" placeholder="آیدی ایتا یا بله یا روبیکا" required value={auth.messengerId} onChange={e=>setAuth({...auth,messengerId:e.target.value})}/></>}
    {mode==="login"&&<input className="inp" type="password" placeholder="رمز عبور" required value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/>}
    {mode==="recovery"&&<><input className="inp" placeholder="توکن بازیابی حساب" required value={auth.token} onChange={e=>setAuth({...auth,token:e.target.value})}/><p className="text-xs leading-6 text-slate-400">توکن بازیابی که هنگام ثبت‌نام دریافت کردید وارد کنید.</p></>}
    <button disabled={busy} className="btn-primary w-full py-3.5">{busy?"لطفاً صبر کنید...":mode==="register"?"ساخت حساب کاربری":mode==="login"?"ورود به حساب":"ورود با توکن بازیابی"}</button>{error&&<p className="rounded-xl bg-red-500/10 p-3 text-center text-sm text-red-300">{error}</p>}
  </form></section></main>;
}
