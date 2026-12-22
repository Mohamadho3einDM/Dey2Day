/**
 * Editable site content: brand copy, contact details and social links.
 *
 * Kept free of database imports so the admin form can share the same field
 * definitions in the browser. Persistence lives in `lib/settings.ts`.
 */

import { resolveSeasonalTheme } from "./seasonal-theme";

export interface HeroSlide {
  /** ImageKit address such as `https://ik.imagekit.io/…` or a local path. */
  url: string;
  /** Caption title on the hero card; an empty title hides the card. */
  title: string;
  /** Caption subtitle shown under the title. */
  subtitle: string;
}

export const MAX_HERO_SLIDES = 8;

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    url: "/images/violet-cake.jpg",
    title: "کیک بنفشهٔ دی",
    subtitle: "اسفنج بادام، کرم بنفشه",
  },
];

export interface PartyPack {
  /** Pack name such as «پک جشن». */
  title: string;
  /** What the pack contains, in one or two sentences. */
  detail: string;
  /** Photos of this pack; the first one is the cover in the slider. */
  photos: string[];
}

export const MAX_PARTY_PACKS = 6;

export const MAX_PACK_PHOTOS = 6;

export const DEFAULT_PARTY_PACKS: PartyPack[] = [
  {
    title: "پک دوتایی",
    detail: "یک جار کیک بنفشه، دو کاپ‌کیک و یک کارت دست‌نویس؛ برای هدیه‌های کوچک و تشکر.",
    photos: ["/images/violet-cake.jpg", "/images/macarons.jpg", "/images/lemon-tart.jpg"],
  },
  {
    title: "پک جشن",
    detail:
      "جعبهٔ هدیه با شش کاپ‌کیک، جار کیک و کارت تبریک؛ مناسب تولد و سالگرد.",
    photos: [
      "/images/party-packs.webp",
      "/images/chocolate-cake.jpg",
      "/images/macarons.jpg",
      "/images/pistachio-cookies.jpg",
    ],
  },
  {
    title: "پک ایونت",
    detail:
      "سفارش حجمی کیک، ماکارون و کوکی با بسته‌بندی هماهنگ و کارت اختصاصی مراسم.",
    photos: [
      "/images/party-packs.webp",
      "/images/chocolate-cake.jpg",
      "/images/croissant.jpg",
      "/images/lemon-tart.jpg",
    ],
  },
];

export interface FaqItem {
  /** The question shown in bold at the top of the entry. */
  q: string;
  /** The answer shown under the question. */
  a: string;
}

export const MAX_FAQ_ITEMS = 12;

export const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    q: "از چه طریقی می‌تونم سفارش بدم؟",
    a: "روی گزینهٔ سفارش در واتساپ بزنید و با واحد فروش ارتباط بگیرید؛ همکارای ما لیست کامل محصولات را برای شما ارسال می‌کنن و سفارش شما را ثبت می‌کنن.",
  },
  {
    q: "هزینهٔ سفارشات از چه طریقی باید پرداخت شود؟",
    a: "همکاران ما تمامی روش‌های موجود را در اختیار شما قرار می‌دهند. لطفاً در واتساپ با ما در ارتباط باشید.",
  },
  {
    q: "تحویل حضوری هم دارید؟",
    a: "خیر، تمامی سفارشات به آدرس شما با هزینهٔ خودتان ارسال می‌شود. سفارشات تعداد بالا هم به‌صورت رایگان با پیک مجموعه ارسال می‌شوند.",
  },
  {
    q: "امکان سفارش خارج از منو هم وجود داره؟",
    a: "بله، از طریق واتساپ با همکاران ما در ارتباط باشید و سفارش مورد نظرتون را ارسال کنید.",
  },
  {
    q: "به شهرستان هم ارسال دارید؟",
    a: "با توجه به اینکه آدرس فعلی ما تنکابن هست، در شهرستان تنکابن به‌صورت خرد و عمده ارسال فوری داریم و در استان مازندران ارسال به‌موقع انجام می‌پذیرد و در مناطق دیگر کشور عزیزمان با هماهنگی قبلی امکان سفارش عمده نیز وجود دارد.",
  },
];

export interface Testimonial {
  /** Customer name shown under the quote. */
  name: string;
  /** Short role or city, e.g. «مشتری ثابت» or «تنکابن». */
  role: string;
  /** The quote text. */
  text: string;
  /** Star rating from 1 to 5. */
  rating: number;
  /** Optional avatar image URL. */
  avatar: string;
}

export const MAX_TESTIMONIALS = 12;

export const DEFAULT_TESTIMONIALS: Testimonial[] = [
  {
    name: "مریم رضایی",
    role: "مشتری ثابت — تنکابن",
    text: "کیک بنفشهٔ دی همیشه برای مهمانی‌های ما رزرو می‌شود؛ عطر بادام و کرم بنفشه‌اش واقعاً خاص است.",
    rating: 5,
    avatar: "",
  },
  {
    name: "علی محمدی",
    role: "مشتری عمده — مازندران",
    text: "پک‌های مجالس با بسته‌بندی تمیز و به‌موقع می‌رسند؛ همکاری با قنادی دی برای مراسم‌ها بی‌دردسر است.",
    rating: 5,
    avatar: "",
  },
  {
    name: "سارا کریمی",
    role: "مشتری — تهران",
    text: "نان‌های صبحگاهی تازه و خوش‌طعم‌اند؛ از وقتی با دی آشنا شدم، نان صبحگاهی را جای دیگری نمی‌گیرم.",
    rating: 4,
    avatar: "",
  },
];

export interface SiteContact {
  name: string;
  phone: string;
  whatsapp: string;
}

/** The two people customers reach on WhatsApp and by phone. */
export const SITE_CONTACTS: SiteContact[] = [
  { name: "خانم حسینی", phone: "09192157331", whatsapp: "https://wa.me/989192157331" },
  { name: "خانم عمرانی", phone: "09020112497", whatsapp: "https://wa.me/989020112497" },
];

export const MAX_SITE_CONTACTS = 8;

function copyDefaultContacts(): SiteContact[] {
  return SITE_CONTACTS.map((contact) => ({ ...contact }));
}

export function serializeContacts(contacts: SiteContact[]): string {
  return JSON.stringify(contacts);
}

/** Validates the stored contact list, dropping blank rows and filling defaults. */
export function normalizeContacts(
  raw: string,
): { ok: true; contacts: SiteContact[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, contacts: copyDefaultContacts() };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "فهرست شماره‌های تماس معتبر نیست." };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: "فهرست شماره‌های تماس معتبر نیست." };
  }

  const contacts: SiteContact[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const name = (typeof item.name === "string" ? item.name.trim() : "").slice(0, 60);
    const phone = (typeof item.phone === "string" ? item.phone.trim() : "").slice(0, 40);
    if (!name && !phone) continue;
    if (phone && !/^[0-9۰-۹٠-٩+\s-]+$/.test(phone)) {
      return { ok: false, error: "شمارهٔ تماس باید فقط عدد باشد." };
    }
    let whatsapp = (typeof item.whatsapp === "string" ? item.whatsapp.trim() : "").slice(0, 300);
    if (!whatsapp && phone) {
      const latin = phone
        .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
        .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
      const digits = latin.replace(/[^0-9]/g, "");
      if (digits) whatsapp = `https://wa.me/98${digits.replace(/^0+/, "")}`;
    }
    if (whatsapp && !/^https?:\/\/\S+$/i.test(whatsapp)) {
      return { ok: false, error: "لینک واتساپ باید با https:// یا http:// شروع شود." };
    }
    contacts.push({ name, phone, whatsapp });
    if (contacts.length > MAX_SITE_CONTACTS) {
      return { ok: false, error: `حداکثر ${MAX_SITE_CONTACTS} شمارهٔ تماس مجاز است.` };
    }
  }

  return { ok: true, contacts: contacts.length > 0 ? contacts : copyDefaultContacts() };
}

/** Reads a stored value for rendering; never throws and always returns contacts. */
export function parseContacts(raw: string): SiteContact[] {
  const result = normalizeContacts(raw);
  return result.ok ? result.contacts : copyDefaultContacts();
}

/** The two site mailboxes shown in the footer and the contact settings. */
export const SITE_EMAILS: string[] = ["info@deytoday.ir", "admin@deytoday.ir"];

export const MAX_SITE_EMAILS = 6;

function copyDefaultEmails(): string[] {
  return [...SITE_EMAILS];
}

export function serializeEmails(emails: string[]): string {
  return JSON.stringify(emails);
}

/** Validates the stored email list, dropping blanks and the old hello@ mailbox. */
export function normalizeEmails(
  raw: string,
): { ok: true; emails: string[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, emails: copyDefaultEmails() };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "فهرست ایمیل‌ها معتبر نیست." };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: "فهرست ایمیل‌ها معتبر نیست." };
  }

  const emails: string[] = [];
  for (const entry of parsed) {
    const email = (typeof entry === "string" ? entry.trim() : "").slice(0, 160);
    if (!email) continue;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return { ok: false, error: "ایمیل واردشده معتبر نیست." };
    }
    // The old hello@dey2day.com mailbox is gone.
    if (email.toLowerCase() === "hello@dey2day.com") continue;
    if (!emails.includes(email)) emails.push(email);
    if (emails.length > MAX_SITE_EMAILS) {
      return { ok: false, error: `حداکثر ${MAX_SITE_EMAILS} ایمیل مجاز است.` };
    }
  }

  return { ok: true, emails: emails.length > 0 ? emails : copyDefaultEmails() };
}

/** Reads a stored value for rendering; never throws and always returns emails. */
export function parseEmails(raw: string): string[] {
  const result = normalizeEmails(raw);
  return result.ok ? result.emails : copyDefaultEmails();
}

export interface SiteSettings {
  /** Seasonal look of the store front; see `SEASONAL_THEMES` in lib/seasonal-theme.ts. */
  seasonalTheme: string;
  brandName: string;
  tagline: string;
  heroIntro: string;
  heroEyebrow: string;
  heroSlides: string;
  featuredEyebrow: string;
  featuredTitle: string;
  featuredDesc: string;
  partyTitle: string;
  partyIntro: string;
  partyImage: string;
  partyPacks: string;
  partyNote: string;
  footerNote: string;
  aboutShort: string;
  atelierStory: string;
  /** Atelier section photo; empty shows the built-in image. */
  atelierImage: string;
  /** Alt text of the atelier photo; empty shows the translated default. */
  atelierImageAlt: string;
  atelierEyebrow: string;
  atelierTitle: string;
  atelierAccent: string;
  atelierCaption: string;
  founderName: string;
  founderRole: string;
  email: string;
  phone: string;
  /** JSON list of contact people; see SiteContact. */
  contacts: string;
  /** JSON list of site mailboxes. */
  emails: string;
  address: string;
  hours: string;
  instagram: string;
  telegram: string;
  rubika: string;
  bale: string;
  eitaa: string;
  pinterest: string;
  /** JSON list of «سوالات متداول» entries; see FaqItem. */
  faqItems: string;
  /** JSON list of customer testimonials; see Testimonial. */
  testimonials: string;
  /** Eyebrow above the testimonials section. */
  testimonialsEyebrow: string;
  /** Title of the testimonials section. */
  testimonialsTitle: string;
  /** Description under the testimonials title. */
  testimonialsDesc: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  seasonalTheme: "none",
  brandName: "قنادی دی",
  tagline: "ARCHIVE OF TASTE",
  heroIntro:
    "آرشیو زندهٔ قنادی دی؛ جایی که هر کیک و نان با تاریخ پخت، مواد اولیه و داستانش نگه داشته می‌شود. بعضی دستورها هنوز هر روز پخته می‌شوند و بعضی، فقط در همین صفحه‌ها زنده می‌مانند.",
  heroEyebrow: "Est. 1398 — Tehran",
  heroSlides: JSON.stringify(DEFAULT_HERO_SLIDES),
  featuredEyebrow: "Featured Today",
  featuredTitle: "منتخب امروز",
  featuredDesc:
    "سه دستوری که این هفته بیشتر از همه از تنور بیرون آمده‌اند؛ با همان تاریخ پخت و جزئیاتی که در دفتر قنادی ثبت شده است.",
  partyTitle: "پک‌های مجالس و ایونت",
  partyIntro:
    "برای تولد، دورهمی، مراسم کاری و هر مناسبتی که دوست دارید شیرینی‌اش از آشپزخانهٔ دی بیاید، پک‌های آماده داریم؛ از جعبهٔ هدیهٔ کوچک تا سفارش حجمی برای ایونت. تعداد، بسته‌بندی و کارت اختصاصی را با هم هماهنگ می‌کنیم.",
  partyImage: "/images/party-packs.webp",
  partyPacks: JSON.stringify(DEFAULT_PARTY_PACKS),
  partyNote: "سفارش پک‌ها با هماهنگی ۴۸ ساعته و تحویل در تهران انجام می‌شود.",
  footerNote: "Baked slowly in Tehran",
  aboutShort:
    "آرشیوی آرام از کیک، نان و شیرینی‌های دست‌ساز قنادی دی. هر محصول با تاریخ پخت، مواد اولیه و داستانش نگه داشته می‌شود؛ حتی دستورهایی که دیگر پخته نمی‌شوند.",
  atelierStory:
    "قنادی دی سال ۱۳۹۸ با یک ویترین کوچک و سه دستور شروع شد. از همان روز اول، هر محصول را در دفتری ثبت کردیم: چه روزی پخته شد، با چه موادی، و چه چیزی در آشپزخانه گذشت.\n\nامروز همین دفتر، ستون فقرات آرشیو ماست. بعضی دستورها فصل دارند و برای همیشه نمی‌مانند؛ آن‌ها را به‌جای فراموش‌کردن، آرشیو می‌کنیم تا روزی دوباره برگردند.",
  atelierImage: "/images/atelier.jpg",
  atelierImageAlt: "دست‌های آشپز در حال ورز دادن خمیر در آشپزخانهٔ قنادی دی",
  atelierEyebrow: "The Atelier",
  atelierTitle: "آشپزخانه‌ای که دستورها را",
  atelierAccent: "نگه می‌دارد",
  atelierCaption: "آشپزخانهٔ دی — تهران",
  founderName: "دی",
  founderRole: "بنیان‌گذار و سرآشپز — «آرام بپز، دقیق ثبت کن.»",
  email: "info@deytoday.ir",
  phone: "۰۲۱ ۸۸۷۷ ۶۶۵۵",
  contacts: serializeContacts(SITE_CONTACTS),
  emails: serializeEmails(SITE_EMAILS),
  address: "تهران، خیابان ولیعصر\nکوچهٔ بهار، پلاک ۱۲",
  hours: "شنبه تا پنجشنبه، ۹ صبح تا ۸ شب",
  instagram: "https://instagram.com/dey2day",
  telegram: "https://t.me/dey2day",
  rubika: "",
  bale: "",
  eitaa: "",
  pinterest: "",
  faqItems: JSON.stringify(DEFAULT_FAQ_ITEMS),
  testimonials: JSON.stringify(DEFAULT_TESTIMONIALS),
  testimonialsEyebrow: "Voices of Dey",
  testimonialsTitle: "آنچه مشتریان ما می‌گویند",
  testimonialsDesc:
    "تجربهٔ واقعی مشتریان قنادی دی؛ از کیک‌های جشن تا نان‌های صبحگاهی.",
};

export interface SettingsField {
  key: keyof SiteSettings;
  label: string;
  hint?: string;
  placeholder?: string;
  kind?: "text" | "textarea" | "hero-slides" | "image" | "packs" | "season" | "faq" | "contacts" | "emails" | "testimonials";
  ltr?: boolean;
  max: number;
}

export interface SettingsGroup {
  id: string;
  title: string;
  description: string;
  fields: SettingsField[];
}

export const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    id: "season",
    title: "تم فصلی سایت",
    description:
      "پوستهٔ مناسبتی ویترین را انتخاب کنید. با انتخاب هر تم، رنگ‌ها و المان‌های سه‌بعدی همان مناسبت در همهٔ صفحه‌ها جایگزین می‌شوند؛ با ذخیرهٔ تنظیمات بلافاصله روی سایت اعمال می‌شود.",
    fields: [
      {
        key: "seasonalTheme",
        label: "تم سایت",
        hint: "«تم همیشگی» همان پوستهٔ بنفش همیشگی است. تم‌های بهار، تابستان، پاییز، زمستان، هالویین، یلدا، کریسمس، نوروز، جشنواره، بلک فرایدی، روز پدر، روز مادر و شروع مدارس را می‌توانید هر زمان با همین انتخاب عوض کنید.",
        kind: "season",
        max: 30,
      },
    ],
  },
  {
    id: "hero",
    title: "تصویر و جمله‌های بالای صفحه",
    description:
      "قاب تصویر بالای صفحهٔ اصلی، جملهٔ بالای عنوان و جملهٔ پایین فوتر. می‌توانید چند تصویر اضافه کنید تا به‌آرامی بین آن‌ها جابه‌جا شود.",
    fields: [
      {
        key: "heroSlides",
        label: "تصاویر بالای صفحه",
        hint: "تصاویر را آپلود کنید یا نشانی‌شان را وارد کنید. اگر بیش از یک تصویر باشد، هر چند ثانیه یک‌بار آرام به تصویر بعدی می‌رود. عنوان و زیرنویس هر تصویر روی کارت پایین قاب دیده می‌شود.",
        kind: "hero-slides",
        max: 12000,
      },
      {
        key: "heroEyebrow",
        label: "جملهٔ بالای عنوان",
        hint: "خط کوچک بالای عنوان Dey2day در صفحهٔ اصلی.",
        placeholder: "Est. 1398 — Tehran",
        ltr: true,
        max: 80,
      },
      {
        key: "footerNote",
        label: "جملهٔ پایین فوتر",
        hint: "خط ایتالیک گوشهٔ پایین فوتر.",
        placeholder: "Baked slowly in Tehran",
        ltr: true,
        max: 80,
      },
    ],
  },
  {
    id: "featured",
    title: "بخش منتخب امروز",
    description:
      "بخش «منتخب امروز» در صفحهٔ اصلی: خط کوچک بالای عنوان، عنوان و متن توضیح. کارت‌های این بخش از محصولاتی می‌آید که در پنل، «نمایش در منتخب امروز» برایشان روشن باشد.",
    fields: [
      {
        key: "featuredTitle",
        label: "عنوان بخش",
        placeholder: "منتخب امروز",
        max: 80,
      },
      {
        key: "featuredEyebrow",
        label: "خط کوچک بالای عنوان",
        hint: "خالی بگذارید تا حذف شود.",
        placeholder: "Featured Today",
        ltr: true,
        max: 40,
      },
      {
        key: "featuredDesc",
        label: "متن توضیح زیر عنوان",
        hint: "خالی بگذارید تا حذف شود.",
        kind: "textarea",
        max: 300,
      },
    ],
  },
  {
    id: "party",
    title: "بخش پک‌های مجالس و ایونت",
    description:
      "بخش سفارش پک برای مجالس و ایونت‌ها در صفحهٔ اصلی: تصویر، عنوان، متن معرفی و فهرست پک‌ها.",
    fields: [
      {
        key: "partyImage",
        label: "تصویر جایگزین پک‌ها",
        hint: "فقط برای پک‌هایی استفاده می‌شود که هنوز عکس اختصاصی ندارند؛ کاور همان پک می‌شود. عکس‌های اصلی هر پک را در «فهرست پک‌ها» بگذارید.",
        kind: "image",
        max: 500,
      },
      {
        key: "partyTitle",
        label: "عنوان بخش",
        placeholder: "پک‌های مجالس و ایونت",
        max: 80,
      },
      {
        key: "partyNote",
        label: "جملهٔ کوتاه زیر پک‌ها",
        hint: "مثلاً زمان هماهنگی یا محدودهٔ ارسال. خالی بگذارید تا حذف شود.",
        placeholder: "سفارش پک‌ها با هماهنگی ۴۸ ساعته و تحویل در تهران انجام می‌شود.",
        max: 120,
      },
      {
        key: "partyIntro",
        label: "متن معرفی پک‌ها",
        kind: "textarea",
        max: 600,
      },
      {
        key: "partyPacks",
        label: "فهرست پک‌ها",
        hint: "هر پک یک عنوان، یک توضیح کوتاه و یک آلبوم عکس دارد؛ اولین عکس، کاور پک در اسلایدر است و با کلیک روی پک، بقیهٔ عکس‌ها در آرشیو باز می‌شوند. حداکثر ۶ پک نمایش داده می‌شود.",
        kind: "packs",
        max: 12000,
      },
    ],
  },
  {
    id: "atelier",
    title: "بخش آشپزخانه (دربارهٔ دی)",
    description:
      "بخش «آشپزخانه‌ای که دستورها را نگه می‌دارد» در صفحهٔ اصلی: عکس، خط بالای عنوان، عنوان، کلمهٔ رنگی، برچسب روی عکس، داستان و کارت بنیان‌گذار.",
    fields: [
      {
        key: "atelierImage",
        label: "عکس بخش آشپزخانه",
        hint: "عکس را آپلود کنید یا نشانی‌اش را بگذارید. با دکمهٔ بازگشت، عکس پیش‌فرض برمی‌گردد.",
        kind: "image",
        max: 500,
      },
      {
        key: "atelierImageAlt",
        label: "توضیح عکس (برای نابینایان و گوگل)",
        hint: "کوتاه بنویسید در عکس چه چیزی دیده می‌شود.",
        placeholder: "دست‌های آشپز در حال ورز دادن خمیر در آشپزخانهٔ قنادی دی",
        max: 160,
      },
      {
        key: "atelierEyebrow",
        label: "خط کوچک بالای عنوان",
        hint: "خالی بگذارید تا حذف شود.",
        placeholder: "The Atelier",
        ltr: true,
        max: 40,
      },
      {
        key: "atelierTitle",
        label: "عنوان",
        placeholder: "آشپزخانه‌ای که دستورها را",
        max: 80,
      },
      {
        key: "atelierAccent",
        label: "کلمهٔ رنگی آخر عنوان",
        hint: "این بخش با رنگ بنفش روشن نمایش داده می‌شود. خالی بگذارید تا حذف شود.",
        placeholder: "نگه می‌دارد",
        max: 40,
      },
      {
        key: "atelierCaption",
        label: "برچسب روی عکس",
        hint: "خالی بگذارید تا برچسب حذف شود.",
        placeholder: "آشپزخانهٔ دی — تهران",
        max: 60,
      },
      {
        key: "founderName",
        label: "نام کارت بنیان‌گذار",
        placeholder: "دی",
        max: 40,
      },
      {
        key: "founderRole",
        label: "توضیح کارت بنیان‌گذار",
        placeholder: "بنیان‌گذار و سرآشپز — «آرام بپز، دقیق ثبت کن.»",
        max: 120,
      },
      {
        key: "atelierStory",
        label: "داستان بیکری (متن بخش)",
        hint: "هر پاراگراف را با یک خط خالی از پاراگراف بعدی جدا کنید.",
        kind: "textarea",
        max: 2000,
      },
    ],
  },
  {
    id: "brand",
    title: "برند و متن‌های سایت",
    description: "نام قنادی، شعار و متن‌هایی که در صفحهٔ اصلی و فوتر دیده می‌شوند.",
    fields: [
      {
        key: "brandName",
        label: "نام برند",
        hint: "زیر لوگوی انگلیسی و در فوتر نمایش داده می‌شود.",
        placeholder: "قنادی دی",
        max: 60,
      },
      {
        key: "tagline",
        label: "شعار کوتاه",
        hint: "خط کوچک انگلیسی کنار نام برند در بالای صفحهٔ اصلی.",
        placeholder: "ARCHIVE OF TASTE",
        ltr: true,
        max: 60,
      },
      {
        key: "heroIntro",
        label: "متن معرفی (بالای صفحهٔ اصلی)",
        kind: "textarea",
        max: 600,
      },
      {
        key: "aboutShort",
        label: "دربارهٔ سایت (فوتر)",
        kind: "textarea",
        max: 600,
      },
    ],
  },
  {
    id: "faq",
    title: "سوالات متداول",
    description: "سؤال و جواب‌هایی که در پنل «سوالات متداول» بالای دکمهٔ «انتقادات و پیشنهادات» در صفحهٔ اصلی نمایش داده می‌شوند. هر سطر یک سؤال است و زیر آن جوابش؛ می‌توانید سؤال اضافه کنید یا چیزی را پاک کنید. خالی‌کردن یک سؤال آن را از سایت حذف می‌کند.",
    fields: [
      {
        key: "faqItems",
        label: "فهرست سوالات متداول",
        hint: "متن‌ها همان‌طور که اینجا نوشته‌اید در سایت دیده می‌شوند. حداکثر ۱۲ سؤال نمایش داده می‌شود.",
        kind: "faq",
        max: 12000,
      },
    ],
  },
  {
    id: "testimonials",
    title: "نظرات مشتریان",
    description:
      "نظرات و امتیازهای مشتریان که در بخش «نظرات مشتریان» صفحهٔ اصلی نمایش داده می‌شوند. هر نظر یک نام، یک نقش یا شهر، متن نظر، امتیاز ۱ تا ۵ و یک عکس اختیاری دارد.",
    fields: [
      {
        key: "testimonialsEyebrow",
        label: "خط کوچک بالای عنوان",
        hint: "خالی بگذارید تا حذف شود.",
        placeholder: "Voices of Dey",
        ltr: true,
        max: 40,
      },
      {
        key: "testimonialsTitle",
        label: "عنوان بخش",
        placeholder: "آنچه مشتریان ما می‌گویند",
        max: 80,
      },
      {
        key: "testimonialsDesc",
        label: "متن توضیح زیر عنوان",
        hint: "خالی بگذارید تا حذف شود.",
        kind: "textarea",
        max: 300,
      },
      {
        key: "testimonials",
        label: "فهرست نظرات مشتریان",
        hint: "هر نظر یک نام، یک نقش یا شهر، متن نظر، امتیاز و یک عکس اختیاری دارد. حداکثر ۱۲ نظر نمایش داده می‌شود.",
        kind: "testimonials",
        max: 12000,
      },
    ],
  },
  {
    id: "contact",
    title: "اطلاعات تماس",
    description: "شماره‌های تماس و واتساپ، ایمیل‌ها، آدرس بیکری و ساعات کاری؛ همهٔ این‌ها در فوتر و دکمه‌های تماس و واتساپ سایت دیده می‌شوند و از همینجا قابل تغییرند.",
    fields: [
      {
        key: "contacts",
        label: "فهرست شماره‌های تماس",
        hint: "نام هر نفر، شماره تماس و لینک واتساپ او. لینک واتساپ را خالی بگذارید تا خودکار از شماره ساخته شود. ردیف خالی، نمایش داده نمی‌شود.",
        kind: "contacts",
        max: 12000,
      },
      {
        key: "emails",
        label: "فهرست ایمیل‌ها",
        hint: "ایمیل‌های سایت که در فوتر نمایش داده می‌شوند. ایمیل اول در بخش «پک‌ها» هم برای تماس استفاده می‌شود.",
        kind: "emails",
        max: 2000,
      },
      {
        key: "phone",
        label: "شمارهٔ تلفن ثابت",
        hint: "با همان شکل و فاصله‌گذاری‌ای که می‌خواهید نمایش داده شود.",
        placeholder: "۰۲۱ ۸۸۷۷ ۶۶۵۵",
        max: 40,
      },
      {
        key: "address",
        label: "آدرس بیکری",
        hint: "هر خط، یک خط در فوتر می‌شود.",
        kind: "textarea",
        max: 300,
      },
      {
        key: "hours",
        label: "ساعات کاری",
        placeholder: "شنبه تا پنجشنبه، ۹ صبح تا ۸ شب",
        max: 120,
      },
    ],
  },
  {
    id: "social",
    title: "شبکه‌های اجتماعی",
    description: "هر لینک را کامل وارد کنید؛ فیلد خالی، آیکونش را از فوتر حذف می‌کند.",
    fields: [
      {
        key: "instagram",
        label: "اینستاگرام",
        placeholder: "https://instagram.com/dey2day",
        ltr: true,
        max: 300,
      },
      {
        key: "telegram",
        label: "تلگرام",
        placeholder: "https://t.me/dey2day",
        ltr: true,
        max: 300,
      },
      {
        key: "rubika",
        label: "روبیکا",
        hint: "نشانی پروفایل یا کانال در روبیکا؛ مثلاً https://rubika.ir/dey2day",
        placeholder: "https://rubika.ir/dey2day",
        ltr: true,
        max: 300,
      },
      {
        key: "bale",
        label: "بله",
        hint: "نشانی پروفایل یا گروه در پیام‌رسان بله.",
        placeholder: "https://ble.ir/dey2day",
        ltr: true,
        max: 300,
      },
      {
        key: "eitaa",
        label: "ایتا",
        hint: "نشانی کانال یا گروه در پیام‌رسان ایتا.",
        placeholder: "https://eitaa.com/dey2day",
        ltr: true,
        max: 300,
      },
      {
        key: "pinterest",
        label: "پینترست",
        placeholder: "https://pinterest.com/dey2day",
        ltr: true,
        max: 300,
      },
    ],
  },
];

export const SETTINGS_FIELDS: SettingsField[] = SETTINGS_GROUPS.flatMap(
  (group) => group.fields,
);

const URL_KEYS: (keyof SiteSettings)[] = [
  "instagram",
  "telegram",
  "rubika",
  "bale",
  "eitaa",
  "pinterest",
];

export type SettingsValidation =
  | { ok: true; value: SiteSettings }
  | { ok: false; error: string };

export function validateSettings(raw: unknown): SettingsValidation {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "داده‌های ارسالی معتبر نیست." };
  }

  const body = raw as Record<string, unknown>;
  const value: SiteSettings = { ...DEFAULT_SETTINGS };

  for (const field of SETTINGS_FIELDS) {
    const input = body[field.key];
    const text = typeof input === "string" ? input.trim() : "";
    if (text.length > field.max) {
      return { ok: false, error: `مقدار «${field.label}» بیش از حد طولانی است.` };
    }
    value[field.key] = text;
  }

  value.seasonalTheme = resolveSeasonalTheme(value.seasonalTheme);

  const slides = normalizeHeroSlides(value.heroSlides);
  if (!slides.ok) return { ok: false, error: slides.error };
  value.heroSlides = serializeHeroSlides(slides.slides);

  const packs = normalizePartyPacks(value.partyPacks);
  if (!packs.ok) return { ok: false, error: packs.error };
  value.partyPacks = serializePartyPacks(packs.packs);

  const faq = normalizeFaqItems(value.faqItems);
  if (!faq.ok) return { ok: false, error: faq.error };
  value.faqItems = serializeFaqItems(faq.items);

  const testimonials = normalizeTestimonials(value.testimonials);
  if (!testimonials.ok) return { ok: false, error: testimonials.error };
  value.testimonials = serializeTestimonials(testimonials.items);

  const contacts = normalizeContacts(value.contacts);
  if (!contacts.ok) return { ok: false, error: contacts.error };
  value.contacts = serializeContacts(contacts.contacts);

  const emails = normalizeEmails(value.emails);
  if (!emails.ok) return { ok: false, error: emails.error };
  value.emails = serializeEmails(emails.emails);
  value.email = emails.emails[0] ?? DEFAULT_SETTINGS.email;

  if (!value.partyImage) value.partyImage = DEFAULT_SETTINGS.partyImage;
  if (!HERO_IMAGE_URL.test(value.partyImage)) {
    return { ok: false, error: "نشانی تصویر پک‌ها باید با https:// یا / شروع شود." };
  }

  if (value.atelierImage && !HERO_IMAGE_URL.test(value.atelierImage)) {
    return { ok: false, error: "نشانی عکس بخش آشپزخانه باید با https:// یا / شروع شود." };
  }

  if (!value.brandName) value.brandName = DEFAULT_SETTINGS.brandName;

  if (value.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.email)) {
    return { ok: false, error: "ایمیل وارد‌شده معتبر نیست." };
  }

  // The old hello@dey2day.com mailbox can never be the saved email.
  if (value.email === "hello@dey2day.com") value.email = emails.emails[0] ?? SITE_EMAILS[0] ?? DEFAULT_SETTINGS.email;

  for (const key of URL_KEYS) {
    const url = value[key];
    if (!url) continue;
    if (!/^https?:\/\/\S+$/i.test(url)) {
      const label = SETTINGS_FIELDS.find((field) => field.key === key)?.label ?? key;
      return { ok: false, error: `لینک ${label} باید با http:// یا https:// شروع شود.` };
    }
  }

  return { ok: true, value };
}

const HERO_IMAGE_URL = /^(https?:\/\/\S+|\/\S*)$/i;

function copyDefaultSlides(): HeroSlide[] {
  return DEFAULT_HERO_SLIDES.map((slide) => ({ ...slide }));
}

export function serializeHeroSlides(slides: HeroSlide[]): string {
  return JSON.stringify(slides);
}

/** Validates the stored hero image list, dropping blank rows and filling defaults. */
export function normalizeHeroSlides(
  raw: string,
): { ok: true; slides: HeroSlide[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, slides: copyDefaultSlides() };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "فهرست تصاویر بالای صفحه معتبر نیست." };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: "فهرست تصاویر بالای صفحه معتبر نیست." };
  }

  const slides: HeroSlide[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const url = (typeof item.url === "string" ? item.url.trim() : "").slice(0, 500);
    if (!url) continue;
    if (!HERO_IMAGE_URL.test(url)) {
      return { ok: false, error: "نشانی هر تصویر باید با https:// یا / شروع شود." };
    }

    const title = typeof item.title === "string" ? item.title.trim() : "";
    const subtitle = typeof item.subtitle === "string" ? item.subtitle.trim() : "";
    if (title.length > 80 || subtitle.length > 120) {
      return { ok: false, error: "عنوان یا زیرنویس یکی از تصاویر بیش از حد طولانی است." };
    }

    slides.push({ url, title, subtitle });
    if (slides.length > MAX_HERO_SLIDES) {
      return {
        ok: false,
        error: `حداکثر ${MAX_HERO_SLIDES} تصویر برای قاب بالای صفحه مجاز است.`,
      };
    }
  }

  return { ok: true, slides: slides.length > 0 ? slides : copyDefaultSlides() };
}

/** Reads a stored value for rendering; never throws and always returns a slide. */
export function parseHeroSlides(raw: string): HeroSlide[] {
  const result = normalizeHeroSlides(raw);
  return result.ok ? result.slides : copyDefaultSlides();
}

function copyDefaultPacks(): PartyPack[] {
  return DEFAULT_PARTY_PACKS.map((pack) => ({ ...pack, photos: [...pack.photos] }));
}

export function serializePartyPacks(packs: PartyPack[]): string {
  return JSON.stringify(packs);
}

/** Validates the stored pack list, dropping empty rows and filling defaults. */
export function normalizePartyPacks(
  raw: string,
): { ok: true; packs: PartyPack[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, packs: copyDefaultPacks() };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "فهرست پک‌ها معتبر نیست." };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: "فهرست پک‌ها معتبر نیست." };
  }

  const packs: PartyPack[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const title = (typeof item.title === "string" ? item.title.trim() : "").slice(0, 80);
    const detail = (typeof item.detail === "string" ? item.detail.trim() : "").slice(0, 300);
    if (!title && !detail) continue;

    const photos: string[] = [];
    if (Array.isArray(item.photos)) {
      for (const entry of item.photos) {
        if (typeof entry !== "string") continue;
        const url = entry.trim().slice(0, 500);
        if (!url) continue;
        if (!HERO_IMAGE_URL.test(url)) {
          return { ok: false, error: "نشانی هر عکس پک باید با https:// یا / شروع شود." };
        }
        photos.push(url);
      }
    } else {
      // Packs saved before the archive existed have no photo list at all; give
      // them the default photos of the pack with the same name.
      const fallback = DEFAULT_PARTY_PACKS.find((pack) => pack.title === title);
      if (fallback) photos.push(...fallback.photos);
    }

    packs.push({ title, detail, photos: photos.slice(0, MAX_PACK_PHOTOS) });
    if (packs.length > MAX_PARTY_PACKS) {
      return { ok: false, error: `حداکثر ${MAX_PARTY_PACKS} پک مجاز است.` };
    }
  }

  return { ok: true, packs: packs.length > 0 ? packs : copyDefaultPacks() };
}

/** Reads a stored pack list for rendering; never throws and always returns packs. */
export function parsePartyPacks(raw: string): PartyPack[] {
  const result = normalizePartyPacks(raw);
  return result.ok ? result.packs : copyDefaultPacks();
}

function copyDefaultFaqItems(): FaqItem[] {
  return DEFAULT_FAQ_ITEMS.map((item) => ({ ...item }));
}

export function serializeFaqItems(items: FaqItem[]): string {
  return JSON.stringify(items);
}

/** Validates the stored FAQ list, dropping blank rows and filling defaults. */
export function normalizeFaqItems(
  raw: string,
): { ok: true; items: FaqItem[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, items: copyDefaultFaqItems() };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "فهرست سوالات متداول معتبر نیست." };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: "فهرست سوالات متداول معتبر نیست." };
  }

  const items: FaqItem[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const q = (typeof item.q === "string" ? item.q.trim() : "").slice(0, 200);
    const a = (typeof item.a === "string" ? item.a.trim() : "").slice(0, 600);
    if (!q && !a) continue;
    items.push({ q, a });
    if (items.length > MAX_FAQ_ITEMS) {
      return {
        ok: false,
        error: `حداکثر ${MAX_FAQ_ITEMS} سؤال در سوالات متداول مجاز است.`,
      };
    }
  }

  return { ok: true, items: items.length > 0 ? items : copyDefaultFaqItems() };
}

/** Reads a stored FAQ list for rendering; never throws and always returns items. */
export function parseFaqItems(raw: string): FaqItem[] {
  const result = normalizeFaqItems(raw);
  return result.ok ? result.items : copyDefaultFaqItems();
}

function copyDefaultTestimonials(): Testimonial[] {
  return DEFAULT_TESTIMONIALS.map((item) => ({ ...item }));
}

export function serializeTestimonials(items: Testimonial[]): string {
  return JSON.stringify(items);
}

/** Validates the stored testimonial list, dropping blank rows and filling defaults. */
export function normalizeTestimonials(
  raw: string,
): { ok: true; items: Testimonial[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, items: copyDefaultTestimonials() };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "فهرست نظرات مشتریان معتبر نیست." };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: "فهرست نظرات مشتریان معتبر نیست." };
  }

  const items: Testimonial[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const name = (typeof item.name === "string" ? item.name.trim() : "").slice(0, 80);
    const role = (typeof item.role === "string" ? item.role.trim() : "").slice(0, 120);
    const textValue = (typeof item.text === "string" ? item.text.trim() : "").slice(0, 600);
    const avatar = (typeof item.avatar === "string" ? item.avatar.trim() : "").slice(0, 500);
    let rating = typeof item.rating === "number" ? item.rating : Number(item.rating);
    if (!Number.isFinite(rating)) rating = 5;
    rating = Math.min(5, Math.max(1, Math.round(rating)));
    if (avatar && !HERO_IMAGE_URL.test(avatar)) {
      return { ok: false, error: "نشانی تصویر نظر باید با https:// یا / شروع شود." };
    }
    if (!name && !textValue) continue;
    items.push({ name, role, text: textValue, rating, avatar });
    if (items.length > MAX_TESTIMONIALS) {
      return {
        ok: false,
        error: `حداکثر ${MAX_TESTIMONIALS} نظر مشتری مجاز است.`,
      };
    }
  }

  return { ok: true, items: items.length > 0 ? items : copyDefaultTestimonials() };
}

/** Reads a stored testimonial list for rendering; never throws and always returns items. */
export function parseTestimonials(raw: string): Testimonial[] {
  const result = normalizeTestimonials(raw);
  return result.ok ? result.items : copyDefaultTestimonials();
}
