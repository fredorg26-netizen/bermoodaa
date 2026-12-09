// Shared (client + server safe) description of everything the admin can manage.

export type FieldType = "text" | "textarea" | "number" | "bool" | "image" | "file" | "select" | "datetime";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
}

export interface EntityConfig {
  key: string;
  label: string;
  singular: string;
  icon: string;
  titleField: string;
  subtitleField?: string;
  fields: Field[];
  readOnlyCreate?: boolean;
}

const order: Field = { name: "sortOrder", label: "ترتیب نمایش", type: "number", hint: "عدد کمتر = بالاتر" };
const visible: Field = { name: "visible", label: "نمایش در سایت", type: "bool" };

export const entities: EntityConfig[] = [
  {
    key: "plans",
    label: "پلن‌ها و قیمت‌ها",
    singular: "پلن",
    icon: "💎",
    titleField: "title",
    subtitleField: "price",
    fields: [
      { name: "title", label: "عنوان پلن", type: "text", required: true, placeholder: "ساخت وظاهر مبتدی" },
      { name: "price", label: "قیمت", type: "text", placeholder: "۲,۰۰۰,۰۰۰ تومان" },
      { name: "icon", label: "ایموجی / آیکون", type: "text", placeholder: "🟢" },
      {
        name: "category",
        label: "دسته‌بندی",
        type: "select",
        options: [
          { value: "site", label: "ساخت سایت (مینی‌اپ)" },
          { value: "app", label: "ساخت اپلیکیشن (APK)" },
          { value: "other", label: "سایر خدمات" },
        ],
      },
      { name: "features", label: "ویژگی‌ها (هر خط یک مورد)", type: "textarea" },
      { name: "note", label: "یادداشت / تخفیف", type: "text", placeholder: "۵۰٪ تخفیف برای ۳ نفر اول" },
      { name: "highlight", label: "پلن ویژه (برجسته)", type: "bool" },
      order,
      visible,
    ],
  },
  {
    key: "services",
    label: "خدمات",
    singular: "خدمت",
    icon: "🛠️",
    titleField: "title",
    subtitleField: "description",
    fields: [
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "description", label: "توضیحات", type: "textarea" },
      { name: "icon", label: "ایموجی / آیکون", type: "text", placeholder: "🌐" },
      order,
      visible,
    ],
  },
  {
    key: "projects",
    label: "نمونه‌کارها",
    singular: "نمونه‌کار",
    icon: "🖼️",
    titleField: "title",
    subtitleField: "category",
    fields: [
      { name: "title", label: "عنوان پروژه", type: "text", required: true },
      { name: "description", label: "توضیحات", type: "textarea" },
      { name: "imageUrl", label: "تصویر", type: "image" },
      { name: "link", label: "لینک پروژه", type: "text", placeholder: "https://..." },
      { name: "fileUrl", label: "فایل پروژه (اختیاری)", type: "file", hint: "PDF، ZIP، APK، Word، Excel، ویدیو و ... تا ۱۵ مگابایت؛ کاربر می‌تواند از روی سایت دانلودش کند" },
      { name: "fileLabel", label: "متن دکمه دانلود فایل", type: "text", placeholder: "دانلود فایل" },
      { name: "category", label: "دسته (مثلاً رستوران)", type: "text" },
      order,
      visible,
    ],
  },
  {
    key: "sections",
    label: "بخش‌های دلخواه",
    singular: "بخش",
    icon: "🧩",
    titleField: "title",
    subtitleField: "body",
    fields: [
      { name: "title", label: "عنوان بخش", type: "text", required: true },
      { name: "body", label: "متن", type: "textarea" },
      { name: "imageUrl", label: "تصویر (اختیاری)", type: "image" },
      { name: "buttonText", label: "متن دکمه", type: "text" },
      { name: "buttonUrl", label: "لینک دکمه", type: "text" },
      order,
      visible,
    ],
  },
  {
    key: "stats",
    label: "آمار و اعداد",
    singular: "آمار",
    icon: "📊",
    titleField: "label",
    subtitleField: "value",
    fields: [
      { name: "label", label: "عنوان", type: "text", required: true },
      { name: "value", label: "عدد", type: "number" },
      { name: "suffix", label: "پسوند (+ یا ٪ ...)", type: "text" },
      order,
      visible,
    ],
  },
  {
    key: "faqs",
    label: "سوالات متداول",
    singular: "سوال",
    icon: "❓",
    titleField: "question",
    subtitleField: "answer",
    fields: [
      { name: "question", label: "سوال", type: "text", required: true },
      { name: "answer", label: "پاسخ", type: "textarea" },
      order,
      visible,
    ],
  },
  {
    key: "links",
    label: "لینک‌ها و شبکه‌ها",
    singular: "لینک",
    icon: "🔗",
    titleField: "title",
    subtitleField: "url",
    fields: [
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "url", label: "آدرس لینک", type: "text", placeholder: "https://..." },
      { name: "icon", label: "ایموجی / آیکون", type: "text" },
      order,
      visible,
    ],
  },
  {
    key: "discounts",
    label: "کدهای تخفیف",
    singular: "کد تخفیف",
    icon: "🎟️",
    titleField: "code",
    subtitleField: "percent",
    fields: [
      { name: "code", label: "کد تخفیف", type: "text", required: true, placeholder: "WELCOME20" },
      { name: "percent", label: "درصد تخفیف", type: "number", required: true },
      { name: "capacity", label: "ظرفیت کل (۰ = نامحدود)", type: "number", required: true },
      { name: "expiresAt", label: "زمان باطل شدن کد", type: "datetime", hint: "خالی = بدون تاریخ انقضا" },
      { name: "active", label: "فعال", type: "bool" },
    ],
  },
  {
    key: "messages",
    label: "پیام‌ها و سفارش‌ها",
    singular: "پیام",
    icon: "📩",
    titleField: "name",
    subtitleField: "message",
    readOnlyCreate: true,
    fields: [
      { name: "name", label: "نام", type: "text", required: true },
      { name: "contact", label: "راه ارتباطی", type: "text" },
      { name: "service", label: "سرویس درخواستی", type: "text" },
      { name: "message", label: "پیام", type: "textarea" },
      { name: "read", label: "خوانده شده", type: "bool" },
    ],
  },
];

export const settingGroups: { title: string; fields: Field[] }[] = [
  {
    title: "اطلاعات اصلی سایت",
    fields: [
      { name: "siteName", label: "نام برند", type: "text" },
      { name: "siteTagline", label: "زیرعنوان برند", type: "text" },
      { name: "logoUrl", label: "لوگو (اختیاری)", type: "image" },
      { name: "announcement", label: "نوار اعلان بالای سایت (خالی = مخفی)", type: "text" },
    ],
  },
  {
    title: "بخش اصلی (Hero)",
    fields: [
      { name: "heroBadge", label: "برچسب بالای عنوان", type: "text" },
      { name: "heroTitle", label: "عنوان اصلی", type: "text" },
      { name: "heroHighlight", label: "کلمه‌های رنگی عنوان", type: "text" },
      { name: "heroSubtitle", label: "توضیح اصلی", type: "textarea" },
      { name: "heroButton", label: "متن دکمه اصلی", type: "text" },
      { name: "heroButton2", label: "متن دکمه دوم", type: "text" },
    ],
  },
  {
    title: "تخفیف و پیشنهاد ویژه",
    fields: [
      { name: "offerText", label: "متن پیشنهاد (خالی = مخفی)", type: "textarea" },
      { name: "offerRemaining", label: "ظرفیت باقیمانده", type: "text" },
    ],
  },
  {
    title: "درباره ما و تماس",
    fields: [
      { name: "aboutTitle", label: "عنوان درباره ما", type: "text" },
      { name: "aboutText", label: "متن درباره ما", type: "textarea" },
      { name: "channelUrl", label: "لینک کانال ایتا", type: "text" },
      { name: "baleUrl", label: "لینک کانال بله", type: "text" },
      { name: "channelId", label: "آیدی کانال", type: "text" },
      { name: "supportUrl", label: "لینک پشتیبانی / سفارش", type: "text" },
      { name: "phone", label: "شماره تماس", type: "text" },
      { name: "footerText", label: "متن پایین سایت", type: "text" },
    ],
  },
];

export const defaultSettings: Record<string, string> = {
  siteName: "BERMOODA",
  siteTagline: "مجموعه ساخت وب‌سایت و اپلیکیشن",
  logoUrl: "",
  announcement: "🔥 ساخت سایت مبتدی برای ۳ نفر اول با ۵۰٪ تخفیف!",
  heroBadge: "مجموعه ساخت وب‌سایت و اپلیکیشن",
  heroTitle: "ایده‌ات رو تبدیل می‌کنیم به",
  heroHighlight: "سایت و اپلیکیشن حرفه‌ای",
  heroSubtitle:
    "از مینی‌اپ و سایت فروشگاهی و رستوران تا اپلیکیشن اندروید (APK)؛ سریع، ریسپانسیو و با طراحی مدرن. سفارش بده و در کوتاه‌ترین زمان تحویل بگیر.",
  heroButton: "ثبت سفارش",
  heroButton2: "مشاهده قیمت‌ها",
  offerText: "ساخت سایت مبتدی برای ۳ نفر اول شامل ۵۰ درصد تخفیف می‌باشد ✅",
  offerRemaining: "۳/۳",
  aboutTitle: "درباره BERMOODA",
  aboutText:
    "ما یک مجموعه تخصصی در زمینه طراحی و ساخت وب‌سایت و اپلیکیشن هستیم. نمونه‌کارهای ما را در کانال ایتا ببینید و برای سفارش پروژه خودتان با ما در ارتباط باشید.",
  channelUrl: "https://eitaa.com/sakhtsaytbrmoda",
  baleUrl: "https://ble.ir/BermudaWebsiteDevelopment",
  channelId: "@sakhtsaytbrmoda",
  supportUrl: "https://eitaa.com/sakhtsaytbrmoda",
  phone: "",
  footerText: "تمامی حقوق برای BERMOODA محفوظ است.",
};
