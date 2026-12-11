"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/site/Logo";
import { entities } from "@/lib/entities";
import { EntityManager } from "./EntityManager";
import { SettingsEditor } from "./SettingsEditor";
import { SupportInbox } from "./SupportInbox";
import { UsersManager } from "./UsersManager";
import { PublicChatManager } from "./PublicChatManager";
import { OwnerPanel } from "./OwnerPanel";

type Tab = "home" | "settings" | string;

export function AdminPanel({ initialUnread }: { initialUnread: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("home");
  const [menu, setMenu] = useState(false);
  const [supportTarget, setSupportTarget] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [unread, setUnread] = useState(initialUnread);

  async function refreshCounts() {
    const out: Record<string, number> = {};
    await Promise.all(
      entities.map(async (e) => {
        const r = await fetch(`/api/admin/entity/${e.key}`, { cache: "no-store" });
        if (r.ok) {
          const j = (await r.json()) as { rows: { read?: boolean }[] };
          out[e.key] = j.rows.length;
          if (e.key === "messages") setUnread(j.rows.filter((x) => x.read === false).length);
        }
      }),
    );
    setCounts(out);
  }

  useEffect(() => {
    refreshCounts();
  }, []);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  const current = entities.find((e) => e.key === tab);

  const items: { key: string; label: string; icon: string; badge?: number }[] = [
    { key: "home", label: "داشبورد", icon: "🏠" },
    { key: "settings", label: "تنظیمات سایت", icon: "⚙️" },
    { key: "support", label: "چت پشتیبانی", icon: "💬" },
    { key: "public-chat", label: "چت عمومی", icon: "👥" },
    { key: "users", label: "کاربران ثبت‌نام‌شده", icon: "👤" },
    { key: "owner", label: "پنل مالک", icon: "👑" },
    ...entities.map((e) => ({ key: e.key, label: e.label, icon: e.icon, badge: e.key === "messages" ? unread : undefined })),
  ];

  const Sidebar = (
    <nav className="space-y-1.5">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => {
            if (it.key === "support") setSupportTarget("");
            setTab(it.key);
            setMenu(false);
          }}
          className={`relative flex w-full items-center gap-3 rounded-xl px-4 py-3 text-right text-sm font-semibold transition ${tab === it.key ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
        >
          {tab === it.key && <motion.span layoutId="side" className="absolute inset-0 rounded-xl bg-gradient-to-l from-violet-600/60 to-fuchsia-600/40" />}
          <span className="relative text-lg">{it.icon}</span>
          <span className="relative flex-1">{it.label}</span>
          {!!it.badge && <span className="relative rounded-full bg-orange-500 px-2 py-0.5 text-[11px] text-white">{it.badge}</span>}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="relative min-h-screen">
      <div className="grid-bg pointer-events-none fixed inset-0 opacity-50" />
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-white/10 bg-[#07060f]/85 px-5 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 lg:hidden" onClick={() => setMenu((m) => !m)}>
            ☰
          </button>
          <Logo size={36} />
          <div>
            <div className="font-extrabold tracking-wider text-white">BERMOODA</div>
            <div className="text-[11px] text-slate-400">پنل مدیریت</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a href="/" target="_blank" className="btn-ghost px-4 py-2 text-sm">
            مشاهده سایت ↗
          </a>
          <button onClick={logout} className="rounded-full bg-red-500/20 px-4 py-2 text-sm text-red-300 hover:bg-red-500/40">
            خروج
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] bg-black/60 lg:hidden" onClick={() => setMenu(false)}>
            <motion.div initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} className="absolute inset-y-0 right-0 w-72 overflow-y-auto bg-[#0b0919] p-4" onClick={(e) => e.stopPropagation()}>
              {Sidebar}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative mx-auto flex max-w-7xl gap-8 px-5 py-8">
        <aside className="sticky top-24 hidden h-fit w-64 shrink-0 lg:block">
          <div className="glass rounded-3xl p-3">{Sidebar}</div>
        </aside>
        <main className="min-w-0 flex-1">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              {tab === "home" && (
                <div>
                  <h2 className="text-2xl font-extrabold text-white">👋 خوش آمدی به پنل مدیریت</h2>
                  <p className="mt-2 text-slate-400">از اینجا هر چیزی را که بخواهی به سایت اضافه، ویرایش یا حذف کن؛ تغییرات بلافاصله روی سایت اعمال می‌شود.</p>
                  <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {entities.map((e, i) => (
                      <motion.button
                        key={e.key}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        whileHover={{ y: -6 }}
                        onClick={() => setTab(e.key)}
                        className="glass rounded-3xl p-6 text-right transition hover:border-violet-400/50"
                      >
                        <div className="text-4xl">{e.icon}</div>
                        <div className="mt-3 font-bold text-white">{e.label}</div>
                        <div className="mt-1 text-sm text-slate-400">
                          {(counts[e.key] ?? 0).toLocaleString("fa-IR")} مورد
                          {e.key === "messages" && unread > 0 && <span className="mr-2 rounded-full bg-orange-500 px-2 py-0.5 text-xs text-white">{unread.toLocaleString("fa-IR")} جدید</span>}
                        </div>
                      </motion.button>
                    ))}
                    <motion.button whileHover={{ y: -6 }} onClick={() => setTab("settings")} className="glass rounded-3xl p-6 text-right transition hover:border-violet-400/50">
                      <div className="text-4xl">⚙️</div>
                      <div className="mt-3 font-bold text-white">تنظیمات سایت</div>
                      <div className="mt-1 text-sm text-slate-400">متن‌ها، لوگو، لینک کانال، تخفیف و ...</div>
                    </motion.button>
                  </div>
                </div>
              )}
              {tab === "settings" && <SettingsEditor />}
              {tab === "support" && <SupportInbox key={supportTarget} initialConversation={supportTarget} />}
              {tab === "public-chat" && <PublicChatManager />}
              {tab === "users" && <UsersManager onMessage={(id) => { setSupportTarget(id); setTab("support"); }} />}
              {tab === "owner" && <OwnerPanel />}
              {current && <EntityManager key={current.key} cfg={current} onChanged={refreshCounts} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
