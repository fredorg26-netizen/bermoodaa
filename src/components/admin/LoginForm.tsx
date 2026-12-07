"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/site/Logo";

export function LoginForm() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, password }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(j.error ?? "خطا");
      router.refresh();
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "خطا");
      setLoading(false);
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-5">
      <div className="grid-bg absolute inset-0" />
      <div className="absolute -right-24 top-10 h-80 w-80 rounded-full bg-violet-600/30 blur-[100px]" />
      <div className="absolute -left-24 bottom-10 h-80 w-80 rounded-full bg-fuchsia-600/25 blur-[100px]" />
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="glass relative w-full max-w-sm space-y-4 rounded-3xl p-8"
      >
        <div className="flex flex-col items-center gap-3 pb-2">
          <div className="animate-float">
            <Logo size={72} />
          </div>
          <h1 className="text-xl font-extrabold text-white">ورود به پنل مدیریت</h1>
          <p className="text-xs text-slate-400">BERMOODA Admin</p>
        </div>
        <input className="inp" dir="ltr" placeholder="آیدی" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} required />
        <input className="inp" dir="ltr" type="password" placeholder="رمز عبور" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && (
          <motion.p initial={{ x: -8 }} animate={{ x: [0, -8, 8, -6, 6, 0] }} className="rounded-xl bg-red-500/15 p-2.5 text-center text-sm text-red-300">
            {error}
          </motion.p>
        )}
        <button disabled={loading} className="btn-primary w-full py-3 disabled:opacity-60">
          {loading ? "در حال ورود..." : "ورود"}
        </button>
        <a href="/" className="block text-center text-xs text-slate-500 hover:text-slate-300">
          ← بازگشت به سایت
        </a>
      </motion.form>
    </main>
  );
}
