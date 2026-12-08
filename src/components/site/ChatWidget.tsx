"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
type ChatMessage = { id: number; sender: string; body: string; createdAt: string };
const READ_KEY = "bermooda_support_last_seen_admin_id";
export function ChatWidget() {
  const [open,setOpen]=useState(false), [messages,setMessages]=useState<ChatMessage[]>([]), [value,setValue]=useState(""), [name,setName]=useState(""), [busy,setBusy]=useState(false), [error,setError]=useState(""), [lastSeen,setLastSeen]=useState(0);
  useEffect(()=>{const n=Number(localStorage.getItem(READ_KEY)||0);setLastSeen(Number.isFinite(n)?n:0);},[]);
  const load=useCallback(async()=>{try{const r=await fetch("/api/support",{cache:"no-store",credentials:"same-origin"});if(r.ok){const j=await r.json();setMessages(j.messages||[]);}else setError("دریافت پیام‌ها ناموفق بود؛ دوباره تلاش کنید.");}catch{setError("ارتباط با پشتیبانی برقرار نشد.");}},[]);
  useEffect(()=>{load();const t=setInterval(load,5000);return()=>clearInterval(t);},[load]);
  const unread=messages.filter(m=>m.sender==="admin"&&m.id>lastSeen).length;
  useEffect(()=>{if(!open)return;const newest=messages.reduce((n,m)=>m.sender==="admin"?Math.max(n,m.id):n,lastSeen);if(newest>lastSeen){setLastSeen(newest);localStorage.setItem(READ_KEY,String(newest));}},[open,messages,lastSeen]);
  function toggle(){setOpen(v=>!v);}
  async function send(e:FormEvent){e.preventDefault();if(!value.trim())return;setBusy(true);setError("");try{const r=await fetch("/api/support",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:value,name})});const d=await r.json();if(!r.ok)throw new Error(d.error||"ارسال پیام ناموفق بود");setValue("");await load();}catch(e){setError(e instanceof Error?e.message:"ارسال پیام ناموفق بود");}finally{setBusy(false);}}
  return <div className="fixed bottom-5 left-5 z-50">
    {open&&<div className="mb-3 flex h-[min(70vh,520px)] w-[min(92vw,360px)] flex-col overflow-hidden rounded-3xl border border-violet-400/30 bg-[#0d0b1a] shadow-2xl shadow-black/50"><div className="flex items-center justify-between bg-gradient-to-l from-violet-700 to-fuchsia-700 p-4"><div><b className="text-white">چت با پشتیبانی</b><p className="text-xs text-violet-100">پاسخ‌گویی از طریق سایت</p></div><button onClick={()=>setOpen(false)} className="text-xl text-white">×</button></div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">{messages.length===0&&<p className="py-8 text-center text-sm text-slate-400">سلام! پیام خود را برای پشتیبانی بنویسید.</p>}{messages.map(m=><div key={m.id} className={`max-w-[85%] rounded-2xl p-3 text-sm leading-6 ${m.sender==="admin"?"ml-auto bg-violet-600/30 text-violet-100":"mr-auto bg-white/10 text-slate-100"}`}><p>{m.body}</p><time className="mt-1 block text-[10px] opacity-50">{new Date(m.createdAt).toLocaleString("fa-IR")}</time></div>)}</div>
      <form onSubmit={send} className="space-y-2 border-t border-white/10 p-3">{error&&<p className="text-xs text-red-300">{error}</p>}<input className="inp text-sm" placeholder="نام (اختیاری)" value={name} onChange={e=>setName(e.target.value)}/><div className="flex gap-2"><input className="inp min-w-0 flex-1 text-sm" placeholder="پیام شما..." value={value} onChange={e=>setValue(e.target.value)}/><button disabled={busy||!value.trim()} className="btn-primary px-4">➤</button></div></form></div>}
    <button onClick={toggle} aria-label="چت با پشتیبانی" className="animate-pulse-glow relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-2xl text-white shadow-xl">{open?"×":"💬"}{!open&&unread>0&&<span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full border-2 border-[#07060f] bg-red-600 px-1 text-xs font-bold text-white">{unread>99?"۹۹+":unread.toLocaleString("fa-IR")}</span>}</button>
  </div>;
}
