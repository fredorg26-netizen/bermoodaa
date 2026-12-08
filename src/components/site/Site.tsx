"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SiteData } from "@/lib/server-db";
import { safeHref } from "@/lib/href";
import { Logo } from "./Logo";
import { OrderForm } from "./OrderForm";
import { ChatWidget } from "./ChatWidget";

const fa = (n: number) => n.toLocaleString("fa-IR");

const fadeUp = {
  hidden: { opacity: 0, y: 36 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const } },
};

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      variants={{
        hidden: fadeUp.hidden,
        show: { ...fadeUp.show, transition: { ...fadeUp.show.transition, delay } },
      }}
    >
      {children}
    </motion.div>
  );
}

function SectionTitle({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <Reveal className="mx-auto mb-14 max-w-2xl text-center">
      <span className="inline-block rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1 text-xs font-semibold text-violet-300">
        {kicker}
      </span>
      <h2 className="mt-4 text-3xl font-extrabold leading-tight text-white md:text-4xl">{title}</h2>
      {sub && <p className="mt-3 leading-8 text-slate-400">{sub}</p>}
      <div className="mx-auto mt-5 h-1 w-20 rounded-full bg-gradient-to-l from-orange-500 via-fuchsia-500 to-violet-500" />
    </Reveal>
  );
}

function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(mv, value, { duration: 2, ease: "easeOut" });
    const unsub = mv.on("change", (v) => {
      if (ref.current) ref.current.textContent = fa(Math.round(v));
    });
    return () => {
      controls.stop();
      unsub();
    };
  }, [inView, value, mv]);
  return (
    <span className="inline-flex items-baseline gap-1" dir="ltr">
      <span ref={ref}>{fa(0)}</span>
      <span>{suffix}</span>
    </span>
  );
}

/* ---------------------------------------------------------------- */

function Announcement({ text }: { text: string }) {
  if (!text) return null;
  const items = Array.from({ length: 8 }, () => text);
  return (
    <div className="relative z-50 overflow-hidden bg-gradient-to-l from-orange-600 via-fuchsia-600 to-violet-700 py-2 text-sm font-semibold text-white">
      <div className="flex w-max animate-marquee gap-16 whitespace-nowrap" dir="ltr">
        {[...items, ...items].map((t, i) => (
          <span key={i} dir="rtl" className="px-4">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Navbar({ s }: { s: Record<string, string> }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const nav = [
    ["خدمات", "#services"],
    ["قیمت‌ها", "#pricing"],
    ["نمونه‌کارها", "#portfolio"],
    ["سوالات", "#faq"],
    ["تماس", "#contact"],
  ];
  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled ? "border-b border-white/10 bg-[#07060f]/80 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <a href="#top" className="flex items-center gap-3">
          <motion.div whileHover={{ rotate: 360 }} transition={{ duration: 0.8 }}>
            <Logo size={42} url={s.logoUrl} />
          </motion.div>
          <div className="leading-tight">
            <div className="text-lg font-extrabold tracking-wider text-white">{s.siteName}</div>
            <div className="hidden text-[11px] text-slate-400 sm:block">{s.siteTagline}</div>
          </div>
        </a>
        <nav className="hidden items-center gap-7 md:flex">
          {nav.map(([t, h]) => (
            <a key={h} href={h} className="group relative text-sm text-slate-300 transition hover:text-white">
              {t}
              <span className="absolute -bottom-1 right-0 h-0.5 w-0 bg-gradient-to-l from-orange-400 to-fuchsia-500 transition-all group-hover:w-full" />
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href={safeHref(s.channelUrl)} target="_blank" rel="noopener noreferrer" className="btn-primary hidden px-5 py-2 text-sm sm:inline-block">
            ورود به کانال
          </a>
          <button
            aria-label="menu"
            onClick={() => setOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 md:hidden"
          >
            <span className="text-xl">{open ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-white/10 bg-[#0b0818]/95 backdrop-blur-xl md:hidden"
          >
            <div className="flex flex-col gap-1 p-4">
              {nav.map(([t, h]) => (
                <a key={h} href={h} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-slate-200 hover:bg-white/5">
                  {t}
                </a>
              ))}
              <a href={safeHref(s.channelUrl)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-2 px-5 py-3 text-center">
                ورود به کانال
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

const codeLines = [
  { c: "text-violet-400", t: "const project = {" },
  { c: "text-slate-300", t: "  type: 'website + app'," },
  { c: "text-slate-300", t: "  design: 'مدرن و حرفه‌ای'," },
  { c: "text-slate-300", t: "  animation: true," },
  { c: "text-slate-300", t: "  adminPanel: true," },
  { c: "text-orange-400", t: "  status: 'تحویل سریع 🚀'" },
  { c: "text-violet-400", t: "};" },
];

function CodeWindow() {
  return (
    <div className="glass relative w-full max-w-md rounded-2xl p-5 shadow-2xl shadow-violet-900/40" dir="ltr">
      <div className="mb-4 flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-red-400" />
        <span className="h-3 w-3 rounded-full bg-yellow-400" />
        <span className="h-3 w-3 rounded-full bg-green-400" />
        <span className="ml-3 text-xs text-slate-500">bermooda.ts</span>
      </div>
      <pre className="font-mono text-[13px] leading-7">
        {codeLines.map((l, i) => (
          <motion.div
            key={i}
            className={l.c}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1 + i * 0.35 }}
          >
            {l.t}
          </motion.div>
        ))}
        <span className="inline-block h-4 w-2 translate-y-1 animate-blink bg-fuchsia-400" />
      </pre>
    </div>
  );
}

function Hero({ s }: { s: Record<string, string> }) {
  const { scrollY } = useScroll();
  const y1 = useSpring(useTransform(scrollY, [0, 600], [0, 120]), { stiffness: 80, damping: 20 });
  const y2 = useSpring(useTransform(scrollY, [0, 600], [0, -80]), { stiffness: 80, damping: 20 });
  return (
    <section id="top" className="relative overflow-hidden px-5 pb-24 pt-12 md:pt-20">
      <div className="grid-bg absolute inset-0" />
      <motion.div style={{ y: y1 }} className="absolute -right-32 -top-24 h-96 w-96 rounded-full bg-violet-600/30 blur-[110px]" />
      <motion.div style={{ y: y2 }} className="absolute -left-24 top-40 h-96 w-96 rounded-full bg-fuchsia-600/25 blur-[110px]" />
      <div className="absolute bottom-0 left-1/2 h-64 w-[60%] -translate-x-1/2 rounded-full bg-orange-500/10 blur-[100px]" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-2">
        <motion.div variants={stagger} initial="hidden" animate="show">
          <motion.span
            variants={fadeUp}
            className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-violet-200"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
            {s.heroBadge}
          </motion.span>
          <motion.h1 variants={fadeUp} className="mt-6 text-4xl font-black leading-[1.35] text-white md:text-6xl md:leading-[1.3]">
            {s.heroTitle} <span className="text-gradient">{s.heroHighlight}</span>
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-6 max-w-xl text-base leading-9 text-slate-300 md:text-lg">
            {s.heroSubtitle}
          </motion.p>
          <motion.div variants={fadeUp} className="mt-9 flex flex-wrap gap-4">
            <a href="#contact" className="btn-primary animate-pulse-glow px-8 py-3.5 text-base">
              {s.heroButton} ←
            </a>
            <a href="#pricing" className="btn-ghost px-8 py-3.5 text-base">
              {s.heroButton2}
            </a>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.9, delay: 0.3 }}
          className="relative flex justify-center"
        >
          <div className="absolute inset-0 m-auto h-72 w-72 animate-spin-slow rounded-full border border-dashed border-violet-500/30" />
          <div className="animate-float">
            <CodeWindow />
          </div>
          <div className="absolute -right-2 top-0 animate-float-slow text-5xl drop-shadow-[0_0_20px_rgba(139,92,246,0.8)]">📱</div>
          <div className="absolute -left-2 bottom-6 animate-float text-5xl drop-shadow-[0_0_20px_rgba(217,70,239,0.8)]">🌐</div>
          <div className="absolute bottom-[-18px] right-10 animate-float-slow text-4xl drop-shadow-[0_0_20px_rgba(249,115,22,0.8)]">⚡</div>
        </motion.div>
      </div>
    </section>
  );
}

function Tech() {
  const words = ["Next.js", "React", "Android APK", "PostgreSQL", "Tailwind", "Animation", "Admin Panel", "Responsive", "UI/UX", "Mini App", "SEO"];
  const row = [...words, ...words, ...words, ...words];
  return (
    <div className="relative overflow-hidden border-y border-white/10 bg-white/[0.02] py-5" dir="ltr">
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-10 text-lg font-bold text-slate-500">
            {w} <span className="text-fuchsia-500">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Stats({ items }: { items: SiteData["stats"] }) {
  if (!items.length) return null;
  return (
    <section className="px-5 py-20">
      <motion.div
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true }}
        className="mx-auto grid max-w-6xl grid-cols-2 gap-5 md:grid-cols-4"
      >
        {items.map((st) => (
          <motion.div key={st.id} variants={fadeUp} className="glass rounded-3xl p-6 text-center transition hover:-translate-y-1 hover:border-violet-400/40">
            <div className="text-gradient text-4xl font-black md:text-5xl">
              <Counter value={st.value} suffix={st.suffix} />
            </div>
            <div className="mt-2 text-sm text-slate-400">{st.label}</div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

function Services({ items }: { items: SiteData["services"] }) {
  if (!items.length) return null;
  return (
    <section id="services" className="relative px-5 py-20">
      <div className="mx-auto max-w-6xl">
        <SectionTitle kicker="خدمات ما" title="هر چیزی که برای آنلاین شدن لازم داری" sub="از ایده تا تحویل نهایی، همه مراحل را برایت انجام می‌دهیم." />
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((sv) => (
            <motion.div
              key={sv.id}
              variants={fadeUp}
              whileHover={{ y: -8 }}
              className="group glass relative overflow-hidden rounded-3xl p-7"
            >
              <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-violet-600/20 blur-3xl transition-all duration-500 group-hover:scale-150 group-hover:bg-fuchsia-500/30" />
              <motion.div
                whileHover={{ rotate: [0, -12, 12, 0], scale: 1.15 }}
                className="relative mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-600/40 to-fuchsia-600/30 text-3xl"
              >
                {sv.icon}
              </motion.div>
              <h3 className="relative mb-2 text-lg font-bold text-white">{sv.title}</h3>
              <p className="relative text-sm leading-8 text-slate-400">{sv.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

const catLabels: Record<string, string> = { site: "🌐 ساخت سایت (مینی‌اپ)", app: "📱 اپلیکیشن (APK)", other: "✨ سایر خدمات" };

function Pricing({ plans, s }: { plans: SiteData["plans"]; s: Record<string, string> }) {
  const cats = Array.from(new Set(plans.map((p) => p.category)));
  const [cat, setCat] = useState(cats[0] ?? "site");
  const active = cats.includes(cat) ? cat : cats[0];
  const list = plans.filter((p) => p.category === active);
  if (!plans.length) return null;
  return (
    <section id="pricing" className="relative px-5 py-20">
      <div className="absolute inset-x-0 top-1/3 -z-0 mx-auto h-96 w-[70%] rounded-full bg-violet-700/10 blur-[120px]" />
      <div className="relative mx-auto max-w-6xl">
        <SectionTitle kicker="لیست سفارش‌ها و قیمت" title="پلن مناسب پروژه‌ات را انتخاب کن" />

        {s.offerText && (
          <Reveal className="mx-auto mb-10 max-w-3xl">
            <div className="relative overflow-hidden rounded-2xl border border-orange-400/40 bg-gradient-to-l from-orange-500/15 via-fuchsia-500/10 to-violet-500/15 p-5 text-center">
              <motion.div
                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                animate={{ x: ["-120%", "420%"] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: "linear" }}
              />
              <p className="relative font-bold text-orange-200">
                🎁 {s.offerText}
                {s.offerRemaining && (
                  <span className="mr-2 inline-block rounded-full bg-orange-500 px-3 py-0.5 text-xs text-white">
                    ظرفیت باقیمانده {s.offerRemaining}
                  </span>
                )}
              </p>
            </div>
          </Reveal>
        )}

        {cats.length > 1 && (
          <div className="mx-auto mb-10 flex w-fit flex-wrap justify-center gap-2 rounded-full border border-white/10 bg-white/5 p-1.5">
            {cats.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`relative rounded-full px-5 py-2 text-sm font-semibold transition ${active === c ? "text-white" : "text-slate-400 hover:text-white"}`}
              >
                {active === c && (
                  <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-gradient-to-l from-violet-600 to-fuchsia-600" transition={{ type: "spring", bounce: 0.2, duration: 0.5 }} />
                )}
                <span className="relative">{catLabels[c] ?? c}</span>
              </button>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {list.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -10, scale: 1.02 }}
                className={`relative flex flex-col rounded-3xl p-[1.5px] ${
                  p.highlight ? "bg-gradient-to-br from-orange-400 via-fuchsia-500 to-violet-500" : "bg-white/10"
                }`}
              >
                <div className="flex h-full flex-col rounded-[22px] bg-[#0d0b1a] p-6">
                  {p.highlight && (
                    <span className="absolute -top-3 right-6 rounded-full bg-gradient-to-l from-orange-500 to-fuchsia-500 px-3 py-1 text-xs font-bold text-white">
                      ⭐ پیشنهاد ویژه
                    </span>
                  )}
                  <div className="text-4xl">{p.icon}</div>
                  <h3 className="mt-3 text-base font-bold text-white">{p.title}</h3>
                  <div className="mt-3 text-2xl font-black text-gradient">{p.price}</div>
                  <ul className="mt-5 flex-1 space-y-2.5 text-sm text-slate-300">
                    {p.features
                      .split("\n")
                      .filter(Boolean)
                      .map((f, k) => (
                        <li key={k} className="flex gap-2">
                          <span className="text-green-400">✓</span>
                          {f}
                        </li>
                      ))}
                  </ul>
                  {p.note && <p className="mt-4 rounded-xl bg-orange-500/10 p-3 text-xs leading-6 text-orange-300">✅ {p.note}</p>}
                  <a href="#order" className={`${p.highlight ? "btn-primary" : "btn-ghost"} mt-5 block py-2.5 text-center text-sm`}>
                    سفارش این پلن
                  </a>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function Process() {
  const steps = [
    ["💬", "مشاوره و ثبت سفارش", "ایده و نیازهایت را با ما در میان بگذار."],
    ["🎨", "طراحی و تایید", "طرح اولیه را می‌بینی و نظر می‌دهی."],
    ["⚙️", "توسعه و تست", "ساخت کامل پروژه با بهترین تکنولوژی‌ها."],
    ["🚀", "تحویل و پشتیبانی", "تحویل پروژه و پشتیبانی بعد از آن."],
  ];
  return (
    <section className="px-5 py-20">
      <div className="mx-auto max-w-6xl">
        <SectionTitle kicker="مراحل کار" title="چطور کار می‌کنیم؟" />
        <div className="relative grid gap-6 md:grid-cols-4">
          <div className="absolute inset-x-12 top-9 hidden h-px bg-gradient-to-l from-transparent via-violet-500/50 to-transparent md:block" />
          {steps.map(([ic, t, d], i) => (
            <Reveal key={t} delay={i * 0.12} className="relative text-center">
              <motion.div
                whileHover={{ scale: 1.12, rotate: 6 }}
                className="relative mx-auto grid h-[72px] w-[72px] place-items-center rounded-full border border-violet-400/40 bg-[#0d0b1a] text-3xl shadow-[0_0_30px_rgba(139,92,246,0.35)]"
              >
                {ic}
                <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-fuchsia-500 text-xs font-bold text-white">
                  {fa(i + 1)}
                </span>
              </motion.div>
              <h3 className="mt-4 font-bold text-white">{t}</h3>
              <p className="mt-1 text-sm leading-7 text-slate-400">{d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const grads = [
  "from-violet-700 via-fuchsia-700 to-orange-600",
  "from-orange-700 via-red-700 to-fuchsia-800",
  "from-indigo-800 via-violet-700 to-cyan-600",
  "from-amber-700 via-orange-700 to-rose-700",
];

function Portfolio({ items, channel }: { items: SiteData["projects"]; channel: string }) {
  if (!items.length) return null;
  return (
    <section id="portfolio" className="px-5 py-20">
      <div className="mx-auto max-w-6xl">
        <SectionTitle kicker="نمونه‌کارها" title="بعضی از پروژه‌های ما" sub="برای دیدن نمونه‌کارهای بیشتر به کانال ایتا سر بزن." />
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => {
            const inner = (
              <>
                <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${grads[i % grads.length]}`}>
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt={p.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                  ) : (
                    <div className="grid h-full place-items-center text-7xl opacity-80 transition duration-500 group-hover:scale-125 group-hover:rotate-6">
                      {["🍽️", "🔥", "🎮", "🛒"][i % 4]}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 transition group-hover:opacity-100" />
                  {p.category && <span className="absolute right-3 top-3 rounded-full bg-black/50 px-3 py-1 text-xs backdrop-blur">{p.category}</span>}
                </div>
                <div className="p-5">
                  <h3 className="font-bold text-white">{p.title}</h3>
                  <p className="mt-1 text-sm leading-7 text-slate-400">{p.description}</p>
                  {p.link && <span className="mt-3 inline-block text-sm text-violet-300">مشاهده پروژه ↗</span>}
                </div>
              </>
            );
            const cls = "group glass block overflow-hidden rounded-3xl transition hover:border-violet-400/50 hover:shadow-[0_20px_60px_-20px_rgba(139,92,246,0.6)]";
            return (
              <motion.div key={p.id} variants={fadeUp} whileHover={{ y: -8 }}>
                {p.link ? (
                  <a href={safeHref(p.link)} target="_blank" rel="noopener noreferrer" className={cls}>
                    {inner}
                  </a>
                ) : (
                  <div className={cls}>{inner}</div>
                )}
              </motion.div>
            );
          })}
        </motion.div>
        <Reveal className="mt-10 text-center">
          <a href={safeHref(channel)} target="_blank" rel="noopener noreferrer" className="btn-ghost inline-block px-8 py-3">
            نمونه‌کارهای بیشتر در کانال ←
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function CustomSections({ items }: { items: SiteData["sections"] }) {
  return (
    <>
      {items.map((sec, i) => (
        <section key={sec.id} className="px-5 py-16">
          <div className={`glass mx-auto grid max-w-6xl items-center gap-10 overflow-hidden rounded-[2rem] p-8 md:p-12 ${sec.imageUrl ? "md:grid-cols-2" : ""}`}>
            <Reveal className={i % 2 ? "md:order-2" : ""}>
              <h2 className="text-2xl font-extrabold text-white md:text-3xl">{sec.title}</h2>
              <p className="mt-4 whitespace-pre-line leading-9 text-slate-300">{sec.body}</p>
              {sec.buttonText && (
                <a href={safeHref(sec.buttonUrl)} className="btn-primary mt-6 inline-block px-7 py-3" target={sec.buttonUrl.startsWith("#") ? undefined : "_blank"} rel="noopener noreferrer">
                  {sec.buttonText}
                </a>
              )}
            </Reveal>
            {sec.imageUrl && (
              <motion.div whileHover={{ scale: 1.03, rotate: i % 2 ? 1 : -1 }} className="overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sec.imageUrl} alt={sec.title} loading="lazy" className="h-full w-full object-cover" />
              </motion.div>
            )}
          </div>
        </section>
      ))}
    </>
  );
}

function About({ s, links }: { s: Record<string, string>; links: SiteData["links"] }) {
  return (
    <section className="px-5 py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <div className="glass relative mx-auto grid max-w-sm place-items-center rounded-[2rem] p-10">
            <div className="absolute inset-0 -z-10 animate-pulse rounded-[2rem] bg-gradient-to-br from-violet-600/20 to-fuchsia-600/20 blur-2xl" />
            <div className="animate-float">
              <Logo size={150} url={s.logoUrl} />
            </div>
            <div className="mt-4 text-2xl font-black tracking-widest text-white">{s.siteName}</div>
            <div className="text-sm text-slate-400">{s.channelId}</div>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <h2 className="text-3xl font-extrabold text-white">{s.aboutTitle}</h2>
          <p className="mt-4 whitespace-pre-line leading-9 text-slate-300">{s.aboutText}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={safeHref(s.channelUrl)} target="_blank" rel="noopener noreferrer" className="btn-primary px-6 py-2.5 text-sm">
              📢 کانال ایتا {s.channelId}
            </a>
            {links
              .filter((l) => l.url !== s.channelUrl)
              .map((l) => (
                <a key={l.id} href={safeHref(l.url)} target="_blank" rel="noopener noreferrer" className="btn-ghost px-6 py-2.5 text-sm">
                  {l.icon} {l.title}
                </a>
              ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Faq({ items }: { items: SiteData["faqs"] }) {
  const [open, setOpen] = useState<number | null>(items[0]?.id ?? null);
  if (!items.length) return null;
  return (
    <section id="faq" className="px-5 py-20">
      <div className="mx-auto max-w-3xl">
        <SectionTitle kicker="سوالات متداول" title="جواب سوال‌های رایج" />
        <div className="space-y-3">
          {items.map((f, i) => (
            <Reveal key={f.id} delay={i * 0.05}>
              <div className={`glass overflow-hidden rounded-2xl transition ${open === f.id ? "border-violet-400/50" : ""}`}>
                <button onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center justify-between gap-4 p-5 text-right font-semibold text-white">
                  {f.question}
                  <motion.span animate={{ rotate: open === f.id ? 45 : 0 }} className="text-2xl text-fuchsia-400">
                    +
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {open === f.id && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <p className="px-5 pb-5 leading-8 text-slate-400">{f.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact({ s, plans }: { s: Record<string, string>; plans: SiteData["plans"] }) {
  const [form, setForm] = useState({ name: "", contact: "", service: "", message: "" });
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(j.error ?? "خطا در ارسال");
      setState("done");
      setForm({ name: "", contact: "", service: "", message: "" });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "خطا");
      setState("error");
    }
  }

  return (
    <section id="contact" className="relative px-5 py-20">
      <div className="mx-auto max-w-5xl">
        <SectionTitle kicker="ثبت سفارش" title="پروژه‌ات را همین الان شروع کن" sub="فرم زیر را پر کن تا با تو تماس بگیریم." />
        <div className="grid gap-8 md:grid-cols-5">
          <Reveal className="md:col-span-2">
            <div className="glass h-full rounded-3xl p-7">
              <h3 className="text-lg font-bold text-white">راه‌های ارتباطی</h3>
              <div className="mt-5 space-y-4 text-sm">
                <a href={safeHref(s.supportUrl)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 transition hover:bg-violet-500/20">
                  <span className="text-2xl">📢</span>
                  <span>
                    <span className="block text-slate-400">کانال ایتا</span>
                    <span className="font-semibold text-white" dir="ltr">{s.channelId}</span>
                  </span>
                </a>
                <a href={safeHref(s.baleUrl || "https://ble.ir/BermudaWebsiteDevelopment")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 transition hover:bg-violet-500/20">
                  <span className="text-2xl">💬</span><span><span className="block text-slate-400">کانال بله</span><span className="font-semibold text-white" dir="ltr">BermudaWebsiteDevelopment</span></span>
                </a>
                {s.phone && (
                  <a href={`tel:${s.phone}`} className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 transition hover:bg-violet-500/20">
                    <span className="text-2xl">📞</span>
                    <span>
                      <span className="block text-slate-400">تماس</span>
                      <span className="font-semibold text-white" dir="ltr">{s.phone}</span>
                    </span>
                  </a>
                )}
              </div>
              <p className="mt-6 rounded-2xl bg-orange-500/10 p-4 text-xs leading-7 text-orange-300">
                اگر سایت باز نشد یا تصاویر درست نمایش داده نشدند، لینک سایت را کپی کرده و در مرورگر خود باز کنید.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-3">
            <form onSubmit={submit} className="glass space-y-4 rounded-3xl p-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <input className="inp" placeholder="نام شما *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input className="inp" placeholder="آیدی ایتا / شماره تماس *" required value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
              </div>
              <select className="inp" value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })}>
                <option value="">نوع سرویس درخواستی</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.title}>
                    {p.icon} {p.title} {p.price && `— ${p.price}`}
                  </option>
                ))}
                <option value="سایر">سایر</option>
              </select>
              <textarea className="inp min-h-32" placeholder="توضیح پروژه..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              <button disabled={state === "loading"} className="btn-primary w-full py-3.5 disabled:opacity-60">
                {state === "loading" ? "در حال ارسال..." : "ارسال سفارش 🚀"}
              </button>
              <AnimatePresence>
                {state === "done" && (
                  <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-green-500/15 p-3 text-center text-sm text-green-300">
                    ✅ سفارش شما ثبت شد؛ به زودی با شما تماس می‌گیریم.
                  </motion.p>
                )}
                {state === "error" && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl bg-red-500/15 p-3 text-center text-sm text-red-300">
                    {err}
                  </motion.p>
                )}
              </AnimatePresence>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Footer({ s }: { s: Record<string, string> }) {
  return (
    <footer className="border-t border-white/10 px-5 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center gap-3">
          <Logo size={34} url={s.logoUrl} />
          <span className="font-bold tracking-wider text-white">{s.siteName}</span>
        </div>
        <p className="text-sm text-slate-500">{s.footerText}</p>
        <a href={safeHref(s.channelUrl)} target="_blank" rel="noopener noreferrer" className="text-sm text-violet-300 hover:text-white" dir="ltr">
          {s.channelId}
        </a>
        <a href={safeHref(s.baleUrl || "https://ble.ir/BermudaWebsiteDevelopment")} target="_blank" rel="noopener noreferrer" className="text-sm text-violet-300 hover:text-white" dir="ltr">
          کانال بله
        </a>
      </div>
    </footer>
  );
}

function ProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return <motion.div style={{ scaleX, transformOrigin: "100% 50%" }} className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-gradient-to-l from-orange-500 via-fuchsia-500 to-violet-500" />;
}

export function Site({ data }: { data: SiteData }) {
  const s = data.settings;
  return (
    <div className="relative">
      <ProgressBar />
      <Announcement text={s.announcement} />
      <Navbar s={s} />
      <main>
        <Hero s={s} />
        <Tech />
        <Stats items={data.stats} />
        <Services items={data.services} />
        <Pricing plans={data.plans} s={s} />
        <Process />
        <Portfolio items={data.projects} channel={s.channelUrl} />
        <CustomSections items={data.sections} />
        <About s={s} links={data.links} />
        <Faq items={data.faqs} />
        <OrderForm plans={data.plans} />
        <Contact s={s} plans={data.plans} />
      </main>
      <Footer s={s} />
      <ChatWidget />
    </div>
  );
}
