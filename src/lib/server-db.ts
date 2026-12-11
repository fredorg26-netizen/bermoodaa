import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  faqs,
  links,
  messages,
  plans,
  projects,
  sections,
  services,
  settings,
  stats,
  discounts,
} from "@/db/schema";
import { defaultSettings } from "./entities";

export const tableMap = {
  plans,
  services,
  projects,
  sections,
  stats,
  faqs,
  links,
  messages,
  discounts,
} as const;

export type EntityKey = keyof typeof tableMap;

const g = globalThis as typeof globalThis & { __bermoodaReady?: Promise<void> };

async function init() {
  const stmts = [
    `CREATE TABLE IF NOT EXISTS users (id serial PRIMARY KEY, username varchar(60) NOT NULL UNIQUE, password_hash text NOT NULL, recovery_hash text NOT NULL UNIQUE, messenger_id text NOT NULL DEFAULT '', created_at timestamp NOT NULL DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS settings (key varchar(100) PRIMARY KEY, value text NOT NULL DEFAULT '')`,
    `CREATE TABLE IF NOT EXISTS services (id serial PRIMARY KEY, title text NOT NULL, description text NOT NULL DEFAULT '', icon text NOT NULL DEFAULT '✨', sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true)`,
    `CREATE TABLE IF NOT EXISTS plans (id serial PRIMARY KEY, title text NOT NULL, price text NOT NULL DEFAULT '', icon text NOT NULL DEFAULT '🟢', category text NOT NULL DEFAULT 'site', features text NOT NULL DEFAULT '', note text NOT NULL DEFAULT '', highlight boolean NOT NULL DEFAULT false, sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true)`,
    `CREATE TABLE IF NOT EXISTS projects (id serial PRIMARY KEY, title text NOT NULL, description text NOT NULL DEFAULT '', image_url text NOT NULL DEFAULT '', link text NOT NULL DEFAULT '', file_url text NOT NULL DEFAULT '', category text NOT NULL DEFAULT '', sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true)`,
    `CREATE TABLE IF NOT EXISTS faqs (id serial PRIMARY KEY, question text NOT NULL, answer text NOT NULL DEFAULT '', sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true)`,
    `CREATE TABLE IF NOT EXISTS sections (id serial PRIMARY KEY, title text NOT NULL, body text NOT NULL DEFAULT '', image_url text NOT NULL DEFAULT '', button_text text NOT NULL DEFAULT '', button_url text NOT NULL DEFAULT '', sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true)`,
    `CREATE TABLE IF NOT EXISTS stats (id serial PRIMARY KEY, label text NOT NULL, value integer NOT NULL DEFAULT 0, suffix text NOT NULL DEFAULT '', sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true)`,
    `CREATE TABLE IF NOT EXISTS links (id serial PRIMARY KEY, title text NOT NULL, url text NOT NULL DEFAULT '', icon text NOT NULL DEFAULT '🔗', sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true)`,
    `CREATE TABLE IF NOT EXISTS messages (id serial PRIMARY KEY, name text NOT NULL, contact text NOT NULL DEFAULT '', service text NOT NULL DEFAULT '', message text NOT NULL DEFAULT '', final_price text NOT NULL DEFAULT '', read boolean NOT NULL DEFAULT false, created_at timestamp NOT NULL DEFAULT now())`,
    `ALTER TABLE messages ADD COLUMN IF NOT EXISTS final_price text NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS support_blocked boolean NOT NULL DEFAULT false`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS role varchar(20) NOT NULL DEFAULT 'user'`,
    `CREATE TABLE IF NOT EXISTS discounts (id serial PRIMARY KEY, code varchar(60) NOT NULL UNIQUE, percent integer NOT NULL DEFAULT 0, capacity integer NOT NULL DEFAULT 0, used integer NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true, expires_at timestamp, created_at timestamp NOT NULL DEFAULT now())`,
    `ALTER TABLE discounts ADD COLUMN IF NOT EXISTS expires_at timestamp`,
    `CREATE TABLE IF NOT EXISTS support_messages (id serial PRIMARY KEY, conversation_id varchar(80) NOT NULL, sender varchar(10) NOT NULL, name text NOT NULL DEFAULT 'کاربر سایت', body text NOT NULL, image_mime varchar(40) NOT NULL DEFAULT '', image_data text NOT NULL DEFAULT '', read boolean NOT NULL DEFAULT false, created_at timestamp NOT NULL DEFAULT now())`,
    `ALTER TABLE support_messages ADD COLUMN IF NOT EXISTS image_mime varchar(40) NOT NULL DEFAULT ''`,
    `ALTER TABLE support_messages ADD COLUMN IF NOT EXISTS image_data text NOT NULL DEFAULT ''`,
    `UPDATE support_messages sm SET conversation_id = 'u-' || u.id FROM users u WHERE sm.conversation_id NOT LIKE 'u-%' AND sm.conversation_id IN (SELECT s2.conversation_id FROM support_messages s2 WHERE s2.sender = 'user' AND s2.name = u.username)`,
    `CREATE INDEX IF NOT EXISTS support_messages_conversation_idx ON support_messages(conversation_id, id)`,
    `CREATE TABLE IF NOT EXISTS media (id serial PRIMARY KEY, name text NOT NULL DEFAULT '', mime text NOT NULL, data text NOT NULL, created_at timestamp NOT NULL DEFAULT now())`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS file_url text NOT NULL DEFAULT ''`,
    `CREATE TABLE IF NOT EXISTS public_chat_messages (
      id serial PRIMARY KEY,
      user_id integer NOT NULL,
      username text NOT NULL,
      body text NOT NULL,
      reply_to_id integer,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX IF NOT EXISTS public_chat_messages_id_idx ON public_chat_messages(id)`,
  ];
  for (const s of stmts) await db.execute(sql.raw(s));

  // atomic "seed once" lock
  const lock = await db
    .insert(settings)
    .values({ key: "__seeded", value: "1" })
    .onConflictDoNothing()
    .returning();
  if (lock.length === 0) {
    // Upgrade existing installations without reseeding or duplicating user content.
    await db.delete(faqs).where(eq(faqs.question, "اگر سایت باز نشد یا تصاویر درست نمایش داده نشدند چه کنم؟"));
    await db.delete(plans).where(eq(plans.title, "اپلیکیشن اندروید (APK)"));
    const existingPlans = await db.select({ title: plans.title }).from(plans);
    const titles = new Set(existingPlans.map(p => p.title));
    const appTiers = [
      { title: "برنامه ساده و مبتدی", price: "۳,۰۰۰,۰۰۰ تومان", icon: "🟢", category: "app", features: "ساخت برنامه اندروید ساده\\nخروجی APK آماده نصب", note: "۵۰٪ تخفیف برای ۲ نفر اول (ظرفیت باقیمانده ۱/۱)", sortOrder: 5 },
      { title: "برنامه معمولی", price: "۶,۰۰۰,۰۰۰ تومان", icon: "🔵", category: "app", features: "طراحی و امکانات معمولی\\nخروجی APK آماده نصب", sortOrder: 6 },
      { title: "برنامه پیشرفته", price: "۹,۰۰۰,۰۰۰ تومان", icon: "🟣", category: "app", features: "امکانات پیشرفته و طراحی اختصاصی\\nاتصال به سرویس‌ها", sortOrder: 7 },
      { title: "برنامه حرفه‌ای", price: "۱۱,۰۰۰,۰۰۰ تومان", icon: "👑", category: "app", features: "توسعه حرفه‌ای و اختصاصی\\nامکانات کامل و پشتیبانی", sortOrder: 8 },
    ];
    for (const tier of appTiers) if (!titles.has(tier.title)) await db.insert(plans).values(tier);
    const bale = await db.select({ id: links.id }).from(links).where(eq(links.url, "https://ble.ir/BermudaWebsiteDevelopment")).limit(1);
    if (!bale.length) await db.insert(links).values({ title: "کانال بله", url: "https://ble.ir/BermudaWebsiteDevelopment", icon: "💬", sortOrder: 2 });
    return;
  }

  await db.insert(services).values([
    { title: "ساخت سایت (مینی‌اپ)", description: "سایت‌های ریسپانسیو و مدرن برای کسب‌وکار، فروشگاه، رستوران و شخصی؛ سازگار با موبایل و مینی‌اپ پیام‌رسان‌ها.", icon: "🌐", sortOrder: 1 },
    { title: "ساخت اپلیکیشن اندروید (APK)", description: "تبدیل ایده شما به اپلیکیشن اندروید با فایل APK آماده نصب و رابط کاربری روان.", icon: "📱", sortOrder: 2 },
    { title: "پنل مدیریت و دیتابیس", description: "پنل مدیریت اختصاصی تا خودتان محتوای سایت و اپ را بدون دانش فنی مدیریت کنید.", icon: "🗄️", sortOrder: 3 },
    { title: "طراحی UI/UX و انیمیشن", description: "طراحی زیبا و حرفه‌ای همراه با انیمیشن‌های جذاب که کاربران را جذب می‌کند.", icon: "🎨", sortOrder: 4 },
    { title: "منوی آنلاین و سفارش", description: "منوی دیجیتال و سیستم سفارش آنلاین برای رستوران‌ها و کافه‌ها.", icon: "🍽️", sortOrder: 5 },
    { title: "پشتیبانی و به‌روزرسانی", description: "پشتیبانی بعد از تحویل و اعمال تغییرات و توسعه‌های بعدی پروژه.", icon: "🛟", sortOrder: 6 },
  ]);

  await db.insert(plans).values([
    { title: "ساخت و ظاهر مبتدی", price: "۲,۰۰۰,۰۰۰ تومان", icon: "🟢", category: "site", features: "طراحی ریسپانسیو\nصفحه اصلی + چند بخش\nتحویل سریع\nپشتیبانی اولیه", note: "۵۰٪ تخفیف برای ۳ نفر اول (ظرفیت باقیمانده ۳/۳)", sortOrder: 1 },
    { title: "ساخت و ظاهر متوسط", price: "۵,۰۰۰,۰۰۰ تومان", icon: "🔵", category: "site", features: "طراحی اختصاصی‌تر\nانیمیشن‌های متنوع\nچند صفحه\nپشتیبانی ۱ ماهه", sortOrder: 2 },
    { title: "ساخت و ظاهر پیشرفته", price: "۸,۰۰۰,۰۰۰ تومان", icon: "🟣", category: "site", features: "طراحی کاملاً اختصاصی\nپنل مدیریت و دیتابیس\nانیمیشن‌های حرفه‌ای\nپشتیبانی ۲ ماهه", highlight: true, sortOrder: 3 },
    { title: "ساخت و ظاهر حرفه‌ای", price: "۱۰,۰۰۰,۰۰۰ تومان", icon: "👑", category: "site", features: "همه امکانات پلن پیشرفته\nسیستم سفارش / پرداخت\nبهینه‌سازی کامل\nپشتیبانی ۳ ماهه", sortOrder: 4 },
    { title: "اپلیکیشن اندروید (APK)", price: "استعلام قیمت", icon: "📱", category: "app", features: "خروجی APK آماده نصب\nطراحی اختصاصی\nاتصال به پنل مدیریت\nپشتیبانی", note: "برای قیمت دقیق در کانال پیام دهید", highlight: true, sortOrder: 5 },
  ]);

  await db.insert(projects).values([
    { title: "منو و سفارش آنلاین", description: "سایت منوی دیجیتال با امکان سفارش آنلاین برای رستوران.", category: "رستوران", sortOrder: 1 },
    { title: "چلوکباب کوبیده", description: "وب‌سایت رستوران سنتی با منوی تصویری و طراحی گرم.", category: "رستوران", sortOrder: 2 },
    { title: "پنل رتبه‌بندی گیمرها", description: "داشبورد مدیریت و جدول امتیازات بازیکنان با پنل ادمین.", category: "اپلیکیشن", sortOrder: 3 },
    { title: "مطعم اصیل ایرانی", description: "سایت رستوران با اسلایدر، گالری و ثبت سفارش.", category: "رستوران", sortOrder: 4 },
  ]);

  await db.insert(stats).values([
    { label: "مشترک کانال", value: 266, suffix: "+", sortOrder: 1 },
    { label: "نمونه‌کار", value: 4, suffix: "+", sortOrder: 2 },
    { label: "ریسپانسیو", value: 100, suffix: "٪", sortOrder: 3 },
    { label: "پشتیبانی (ساعت)", value: 24, suffix: "/۷", sortOrder: 4 },
  ]);

  await db.insert(faqs).values([
    { question: "ساخت سایت چقدر زمان می‌برد؟", answer: "بسته به پلن انتخابی، معمولاً بین چند روز تا دو هفته. پلن مبتدی سریع‌ترین زمان تحویل را دارد.", sortOrder: 1 },
    { question: "آیا پنل مدیریت هم دارد؟", answer: "بله، در پلن‌های پیشرفته و حرفه‌ای پنل مدیریت و دیتابیس اختصاصی ارائه می‌شود.", sortOrder: 2 },
    { question: "چطور سفارش بدهم؟", answer: "از فرم ثبت سفارش همین صفحه استفاده کنید یا در کانال ایتا پیام دهید.", sortOrder: 4 },
  ]);

  await db.insert(links).values([
    { title: "کانال ایتا", url: "https://eitaa.com/sakhtsaytbrmoda", icon: "📢", sortOrder: 1 },
    { title: "کانال بله", url: "https://ble.ir/BermudaWebsiteDevelopment", icon: "💬", sortOrder: 2 },
  ]);
}

export function ensureReady(): Promise<void> {
  if (!g.__bermoodaReady) {
    g.__bermoodaReady = init().catch((e) => {
      g.__bermoodaReady = undefined;
      throw e;
    });
  }
  return g.__bermoodaReady;
}

export async function getSettings(): Promise<Record<string, string>> {
  await ensureReady();
  const rows = await db.select().from(settings);
  const out = { ...defaultSettings };
  for (const r of rows) if (!r.key.startsWith("__")) out[r.key] = r.value;
  return out;
}

export async function getSiteData() {
  await ensureReady();
  const [cfg, sv, pl, pr, se, st, fq, ln] = await Promise.all([
    getSettings(),
    db.select().from(services).where(eq(services.visible, true)).orderBy(asc(services.sortOrder), asc(services.id)),
    db.select().from(plans).where(eq(plans.visible, true)).orderBy(asc(plans.sortOrder), asc(plans.id)),
    db.select().from(projects).where(eq(projects.visible, true)).orderBy(asc(projects.sortOrder), asc(projects.id)),
    db.select().from(sections).where(eq(sections.visible, true)).orderBy(asc(sections.sortOrder), asc(sections.id)),
    db.select().from(stats).where(eq(stats.visible, true)).orderBy(asc(stats.sortOrder), asc(stats.id)),
    db.select().from(faqs).where(eq(faqs.visible, true)).orderBy(asc(faqs.sortOrder), asc(faqs.id)),
    db.select().from(links).where(eq(links.visible, true)).orderBy(asc(links.sortOrder), asc(links.id)),
  ]);
  return { settings: cfg, services: sv, plans: pl, projects: pr, sections: se, stats: st, faqs: fq, links: ln };
}

export type SiteData = Awaited<ReturnType<typeof getSiteData>>;

export async function listEntity(key: EntityKey) {
  await ensureReady();
  const t = tableMap[key];
  if (key === "messages") return db.select().from(messages).orderBy(desc(messages.createdAt));
  if (key === "discounts") return db.select().from(discounts).orderBy(desc(discounts.createdAt));
  const tt = t as typeof services;
  return db.select().from(tt).orderBy(asc(tt.sortOrder), asc(tt.id));
}

export async function unreadCount() {
  await ensureReady();
  const r = await db.select({ c: sql<number>`count(*)::int` }).from(messages).where(eq(messages.read, false));
  return r[0]?.c ?? 0;
}
