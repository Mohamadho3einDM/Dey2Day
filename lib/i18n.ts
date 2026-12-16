/**
 * Locale plumbing shared by server and client components.
 *
 * Deliberately free of `next/headers`: the language switcher and other client
 * components import `t` from here. Server-side cookie reading lives in
 * `lib/locale.ts`.
 */
import { MESSAGES, type MessageKey } from "./i18n/messages";
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_PARTY_PACKS,
  DEFAULT_SETTINGS,
  parsePartyPacks,
  serializeHeroSlides,
  serializePartyPacks,
  type HeroSlide,
  type SiteSettings,
  DEFAULT_FAQ_ITEMS,
  SITE_CONTACTS,
  parseContacts,
  parseFaqItems,
  parseHeroSlides,
  serializeContacts,
  serializeFaqItems,
} from "./site-settings";

export type Locale = "fa" | "en" | "ar";

export const LOCALES: Locale[] = ["fa", "en", "ar"];
export const DEFAULT_LOCALE: Locale = "fa";
export const LOCALE_COOKIE = "dey-locale";

export interface LocaleMeta {
  /** Name in its own language, used in the switcher's tooltip. */
  label: string;
  /** Short label for the compact switcher. */
  short: string;
  dir: "rtl" | "ltr";
  /** Value for the <html lang> attribute. */
  htmlLang: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  fa: { label: "فارسی", short: "FA", dir: "rtl", htmlLang: "fa" },
  en: { label: "English", short: "EN", dir: "ltr", htmlLang: "en" },
  ar: { label: "العربية", short: "AR", dir: "rtl", htmlLang: "ar" },
};

export function isLocale(value: unknown): value is Locale {
  return value === "fa" || value === "en" || value === "ar";
}

/**
 * Adds the language prefix to a site path. The default language (fa) stays
 * at the root, so its URLs stay unchanged: `/catalog`, not `/fa/catalog`.
 *
 * `localePath("en", "/catalog?q=cake")` -> `/en/catalog?q=cake`
 * `localePath("en", "/#atelier")` -> `/en#atelier`
 */
export function localePath(locale: Locale, path: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const match = path.match(/^([^?#]*)([?#].*)?$/);
  const base = match?.[1] ?? path;
  const suffix = match?.[2] ?? "";
  const clean = base === "/" ? "" : base.replace(/\/+$/, "");
  return `/${locale}${clean}${suffix}`;
}

/** Splits a browser pathname into its language and its unprefixed path. */
export function splitLocalePath(pathname: string): { locale: Locale; path: string } {
  for (const locale of ["en", "ar"] as const) {
    const prefix = `/${locale}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return { locale, path: pathname.slice(prefix.length) || "/" };
    }
  }
  return { locale: DEFAULT_LOCALE, path: pathname || "/" };
}

/** Looks a message up, filling `{name}` placeholders when values are given. */
export function t(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  let text: string = MESSAGES[locale][key] ?? MESSAGES.fa[key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

interface PackCopy {
  title: string;
  detail: string;
}

interface LocalizedCopy {
  text: Partial<SiteSettings>;
  slides: HeroSlide[];
  packs: PackCopy[];
  /** Exact Persian values this site stored; each maps to its translation. */
  knownValues: Partial<SiteSettings>;
}

/**
 * Translated versions of the baked-in default copy. When the bakery has not
 * changed a field, the matching translation is shown instead of the Persian
 * default, so a fresh site reads completely in the chosen language. Any field
 * the owner edits is rendered exactly as typed.
 */
const LOCALIZED_COPY: Record<"en" | "ar", LocalizedCopy> = {
  en: {
    text: {
      brandName: "Dey Bakery",
      tagline: "ARCHIVE OF TASTE",
      heroIntro:
        "The living archive of Dey Bakery, where every cake and loaf is kept with its baking date, its ingredients and its story. Some recipes are still baked every day; others survive only on these pages.",
      heroEyebrow: "Est. 1398 — Tehran",
      featuredEyebrow: "Featured Today",
      featuredTitle: "Today's selection",
      featuredDesc:
        "The three recipes that left the oven most often this week, with the baking date and the details kept in the bakery notebook.",
      partyTitle: "Celebration and event packs",
      partyIntro:
        "For birthdays, gatherings, work ceremonies and any occasion where you would like the sweets to come from the Dey kitchen, we have ready-made packs — from a small gift box to volume orders for events. We arrange the quantity, packaging and custom card together.",
      partyNote: "Pack orders are arranged 48 hours ahead and delivered in Tehran.",
      footerNote: "Baked slowly in Tehran",
      aboutShort:
        "A quiet archive of the handmade cakes, breads and pastries of Dey Bakery. Every product is kept with its baking date, ingredients and story — even the recipes that are no longer baked.",
      atelierStory:
        "Dey Bakery began in 1398 with a small shop window and three recipes. From the very first day we recorded every product in a notebook: the day it was baked, the ingredients it used, and what happened in the kitchen.\n\nToday that same notebook is the backbone of our archive. Some recipes have a season and do not last forever; instead of forgetting them, we archive them so they can return one day.",
      hours: "Saturday to Thursday, 9 am to 8 pm",
      address: "Valiasr Street\nBahar Alley, No. 12, Tehran",
      atelierImageAlt: "A baker's hands kneading dough in the Dey bakery kitchen",
      atelierEyebrow: "The Atelier",
      atelierTitle: "A kitchen that",
      atelierAccent: "keeps the recipes",
      atelierCaption: "The Dey kitchen — Tehran",
      founderName: "Dey",
      founderRole: "Founder and head baker — “Bake slowly, record precisely.”",
    },
    slides: [
      {
        url: "/images/violet-cake.jpg",
        title: "The violet cake of Dey",
        subtitle: "Almond sponge, violet cream",
      },
    ],
    packs: [
      {
        title: "Duo pack",
        detail:
          "A jar cake, two cupcakes and a handwritten card — for small gifts and thank-yous.",
      },
      {
        title: "Celebration pack",
        detail:
          "A gift box with six cupcakes, a jar cake and a greeting card — for birthdays and anniversaries.",
      },
      {
        title: "Event pack",
        detail:
          "Volume orders of cake, macarons and cookies with coordinated packaging and a custom event card.",
      },
    ],
    knownValues: {
      brandName: "Dey Bakery",
      heroEyebrow: "Est. 1405 — Tonekabon",
      heroIntro:
        "The living archive of Dey; where every cake and loaf is kept with its baking date, its ingredients and its story. Some recipes are still baked every day; others survive only on these pages.",
      aboutShort:
        "A quiet archive of the handmade cakes, breads and pastries of Dey. Every product is kept with its baking date, ingredients and story — even the recipes that are no longer baked.",
      featuredDesc:
        "The three recipes that left the oven most often this week, with the baking date and the details kept in the Dey notebook.",
      partyNote: "Pack orders are arranged 48 hours ahead and delivered in Mazandaran.",
      footerNote: "Baked slowly in Tonekabon",
      atelierStory:
        "Dey Bakery began in 1405 with a small shop window and three recipes. From the very first day we recorded every product in a notebook: the day it was baked, the ingredients it used, and what happened in the kitchen.\n\nToday that same notebook is the backbone of our archive. Some recipes have a season and do not last forever; instead of forgetting them, we archive them so they can return one day.",
      atelierImageAlt: "A baker's hands kneading dough in the Dey bakery kitchen",
      atelierCaption: "The Dey kitchen — Tonekabon",
      address: "Mazandaran, Tonekabon",
    },
  },
  ar: {
    text: {
      brandName: "حلويات دي",
      tagline: "أرشيف المذاق",
      heroIntro:
        "الأرشيف الحيّ لحلويات دي، حيث يُحفظ كل كيك وخبز مع تاريخ خبزه ومكوّناته وقصته. بعض الوصفات ما زالت تُخبز كل يوم، وبعضها يبقى حيًّا في هذه الصفحات فقط.",
      heroEyebrow: "تأسست ١٣٩٨ — طهران",
      featuredEyebrow: "مختارات اليوم",
      featuredTitle: "مختارات اليوم",
      featuredDesc:
        "ثلاث وصفات خرجت من الفرن أكثر من غيرها هذا الأسبوع، بتاريخ الخبز والتفاصيل المسجّلة في دفتر الحلوى.",
      partyTitle: "باقات المناسبات والفعاليّات",
      partyIntro:
        "لأعياد الميلاد واللقاءات والمناسبات المهنية وكل مناسبة تحبّون أن تأتي حلوياتها من مطبخ دي، لدينا باقات جاهزة؛ من صندوق هدايا صغير إلى طلبات كبيرة للفعاليّات. ننسّق الكمية والتغليف والبطاقة الخاصة معًا.",
      partyNote: "تُرتَّب طلبات الباقات قبل ٤٨ ساعة وتُسلَّم في طهران.",
      footerNote: "يُخبز ببطء في طهران",
      aboutShort:
        "أرشيف هادئ لكيكات وخبز وحلويات حلويات دي المصنوعة يدويًّا. يُحفظ كل منتج مع تاريخ خبزه ومكوّناته وقصته، حتى الوصفات التي لم تعد تُخبز.",
      atelierStory:
        "بدأت حلويات دي عام ١٣٩٨ بواجهة صغيرة وثلاث وصفات. ومن اليوم الأول سجّلنا كل منتج في دفتر: يوم خبزه، ومكوّناته، وما جرى في المطبخ.\n\nواليوم صار ذلك الدفتر هو عمود فقري لأرشيفنا. بعض الوصفات لها موسم ولا تدوم للأبد؛ وبدلًا من نسيانها نؤرشفها لتعود يومًا ما.",
      hours: "السبت إلى الخميس، ٩ صباحًا حتى ٨ مساءً",
      address: "طهران، شارع ولي عصر\nزقاق بهار، رقم ١٢",
      atelierImageAlt: "يدا خبّاز تعجنان العجين في مطبخ حلويات دي",
      atelierEyebrow: "ورشة العمل",
      atelierTitle: "مطبخٌ",
      atelierAccent: "يحفظ الوصفات",
      atelierCaption: "مطبخ دي — طهران",
      founderName: "دي",
      founderRole: "المؤسِّس ورئيس الطهاة — «اخبز ببطء، وسجّل بدقّة.»",
    },
    slides: [
      {
        url: "/images/violet-cake.jpg",
        title: "كيكة البنفسج في دي",
        subtitle: "إسفنج اللوز، كريمة البنفسج",
      },
    ],
    packs: [
      {
        title: "باقة الاثنين",
        detail:
          "كيك في مرطبان، وكب كيك اثنان، وبطاقة بخط اليد؛ للهدايا الصغيرة وكلمات الشكر.",
      },
      {
        title: "باقة الاحتفال",
        detail:
          "صندوق هدايا بستة كب كيك، وكيك في مرطبان، وبطاقة تهنئة؛ لأعياد الميلاد والذكرى السنوية.",
      },
      {
        title: "باقة الفعاليّات",
        detail:
          "طلبات كبيرة من الكيك والماكارون والكوكيز مع تغليف منسّق وبطاقة خاصة بالمناسبة.",
      },
    ],
    knownValues: {
      brandName: "حلويات دي",
      heroEyebrow: "تأسست ١٤٠٥ — تنكابن",
      heroIntro:
        "الأرشيف الحيّ لدي؛ حيث يُحفظ كل كيك وخبز مع تاريخ خبزه ومكوّناته وقصته. بعض الوصفات ما زالت تُخبز كل يوم، وبعضها يبقى حيًّا في هذه الصفحات فقط.",
      aboutShort:
        "أرشيف هادئ لكيكات وخبز وحلويات دي المصنوعة يدويًّا. يُحفظ كل منتج مع تاريخ خبزه ومكوّناته وقصته، حتى الوصفات التي لم تعد تُخبز.",
      featuredDesc:
        "ثلاث وصفات خرجت من الفرن أكثر من غيرها هذا الأسبوع، بتاريخ الخبز والتفاصيل المسجّلة في دفتر دي.",
      partyNote: "تُرتَّب طلبات الباقات قبل ٤٨ ساعة وتُسلَّم في مازندران.",
      footerNote: "يُخبز ببطء في تنكابن",
      atelierStory:
        "بدأت حلويات دي عام ١٤٠٥ بواجهة صغيرة وثلاث وصفات. ومن اليوم الأول سجّلنا كل منتج في دفتر: يوم خبزه، ومكوّناته، وما جرى في المطبخ.\n\nواليوم صار ذلك الدفتر هو عمود فقري لأرشيفنا. بعض الوصفات لها موسم ولا تدوم للأبد؛ وبدلًا من نسيانها نؤرشفها لتعود يومًا ما.",
      atelierImageAlt: "يدا خبّاز تعجنان العجين في مطبخ حلويات دي",
      atelierCaption: "مطبخ دي — تنكابن",
      address: "مازندران، تنكابن",
    },
  },
};

function keepOrTranslate(stored: string, faDefault: string, translated: string): string {
  return stored.trim() === faDefault.trim() ? translated : stored;
}

/**
 * Known stored Persian values for a field, beyond the built-in default:
 * the values the live site actually stored (with the Tonekabon copy).
 * A stored value outside this map is treated as owner-edited and kept.
 */
const KNOWN_FA_VALUES: Partial<Record<keyof SiteSettings, string[]>> = {
  brandName: ["دی بیکری"],
  heroEyebrow: ["Est. 1405—  Tonekabon"],
  heroIntro: [
    "آرشیو زندهٔ دی؛ جایی که هر کیک و نان با تاریخ پخت، مواد اولیه و داستانش نگه داشته می‌شود. بعضی دستورها هنوز هر روز پخته می‌شوند و بعضی، فقط در همین صفحه‌ها زنده می‌مانند.",
  ],
  aboutShort: [
    "آرشیوی آرام از کیک، نان و شیرینی‌های دست‌ساز دی. هر محصول با تاریخ پخت، مواد اولیه و داستانش نگه داشته می‌شود؛ حتی دستورهایی که دیگر پخته نمی‌شوند.",
  ],
  featuredDesc: [
    "سه دستوری که این هفته بیشتر از همه از تنور بیرون آمده‌اند؛ با همان تاریخ پخت و جزئیاتی که در دفتر دی ثبت شده است.",
  ],
  partyNote: ["سفارش پک‌ها با هماهنگی ۴۸ ساعته و تحویل در مازندران انجام می‌شود."],
  footerNote: ["Baked slowly in Tonekabon"],
  atelierStory: [
    "بیکری دی سال 1405 با یک ویترین کوچک و سه دستور شروع شد. از همان روز اول، هر محصول را در دفتری ثبت کردیم: چه روزی پخته شد، با چه موادی، و چه چیزی در آشپزخانه گذشت.\n\nامروز همین دفتر، ستون فقرات آرشیو ماست. بعضی دستورها فصل دارند و برای همیشه نمی‌مانند؛ آن‌ها را به‌جای فراموش‌کردن، آرشیو می‌کنیم تا روزی دوباره برگردند.",
  ],
  atelierImageAlt: ["دست‌های آشپز در حال ورز دادن خمیر در آشپزخانهٔ بیکری دی"],
  atelierCaption: ["آشپزخانهٔ دی — تنکابن"],
  address: ["مازندران ، تنکابن"],
};

/** Translates when the stored value is the built-in default or a known stored value. */
function translateIfKnown(key: keyof SiteSettings, stored: string, translated: string): string {
  const value = stored.trim();
  if (value === DEFAULT_SETTINGS[key].trim()) return translated;
  const known = KNOWN_FA_VALUES[key];
  if (known?.some((item) => item.trim() === value)) return translated;
  return stored;
}

const HERO_SLIDE_COPY: Record<"en" | "ar", { title: string; subtitle: string }[]> = {
  en: [
    { title: "The violet cake of Dey", subtitle: "Almond sponge, violet cream" },
    { title: "Jar cake", subtitle: "In your favorite flavors" },
  ],
  ar: [
    { title: "كيكة البنفسج في دي", subtitle: "إسفنج اللوز، كريمة البنفسج" },
    { title: "كيك المرطبان", subtitle: "بنكهاتك المفضّلة" },
  ],
};

const HERO_SLIDE_KNOWN_FA: { title: string; subtitle: string }[] = [
  { title: "کیک بنفشهٔ دی", subtitle: "اسفنج بادام، کرم بنفشه" },
  { title: "جار کیک", subtitle: "با طعم های دلخواه" },
];

/**
 * Returns the settings a visitor should see in their language: editable fields
 * the owner has customised are left untouched, untouched defaults are replaced
 * with the translated default.
 */
export function localizeSettings(settings: SiteSettings, locale: Locale): SiteSettings {
  if (locale === "fa") return settings;

  const copy = LOCALIZED_COPY[locale];
  const result: SiteSettings = { ...settings };

  for (const key of [
    "brandName",
    "tagline",
    "heroIntro",
    "heroEyebrow",
    "featuredEyebrow",
    "featuredTitle",
    "featuredDesc",
    "partyTitle",
    "partyIntro",
    "partyNote",
    "footerNote",
    "aboutShort",
    "atelierStory",
    "atelierImageAlt",
    "atelierEyebrow",
    "atelierTitle",
    "atelierAccent",
    "atelierCaption",
    "founderName",
    "founderRole",
    "hours",
    "address",
  ] as const) {
    const translated = copy.knownValues[key] ?? copy.text[key];
    if (translated !== undefined) {
      result[key] = translateIfKnown(key, settings[key], translated);
    }
  }

  // Hero slides are translated one by one by image, so a slide the owner
  // added (and its image) keeps its place; only the caption is swapped.
  const slides = parseHeroSlides(settings.heroSlides);
  result.heroSlides = serializeHeroSlides(
    slides.map((slide) => {
      const index = HERO_SLIDE_KNOWN_FA.findIndex((item) => item.title === slide.title.trim());
      if (index < 0) return slide;
      const translated = HERO_SLIDE_COPY[locale][index];
      if (!translated) return slide;
      const known = HERO_SLIDE_KNOWN_FA[index];
      return {
        ...slide,
        title: keepOrTranslate(slide.title, known.title, translated.title),
        subtitle: keepOrTranslate(slide.subtitle, known.subtitle, translated.subtitle),
      };
    }),
  );

  // FAQ: the built-in questions get their translated keys; edited ones stay.
  const faqItems = parseFaqItems(settings.faqItems);
  result.faqItems = serializeFaqItems(
    faqItems.map((item) => {
      const index = DEFAULT_FAQ_ITEMS.findIndex((d) => d.q === item.q.trim());
      if (index < 0) return item;
      const q = t(locale, `faq.q${index + 1}` as "faq.q1");
      const a = t(locale, `faq.a${index + 1}` as "faq.a1");
      return {
        q: keepOrTranslate(item.q, DEFAULT_FAQ_ITEMS[index].q, q),
        a: keepOrTranslate(item.a, DEFAULT_FAQ_ITEMS[index].a, a),
      };
    }),
  );

  // Contact people: the two built-in names get translated; edited ones stay.
  const contacts = parseContacts(settings.contacts);
  result.contacts = serializeContacts(
    contacts.map((contact) => {
      const fallback = SITE_CONTACTS.find((item) => item.phone === contact.phone);
      if (!fallback) return contact;
      const translatedName =
        locale === "en"
          ? fallback.name === "خانم حسینی"
            ? "Ms. Hosseini"
            : "Ms. Omrani"
          : fallback.name === "خانم حسینی"
            ? "السيدة حسيني"
            : "السيدة عمراني";
      return {
        ...contact,
        name: keepOrTranslate(contact.name, fallback.name, translatedName),
      };
    }),
  );

  // Packs are translated one by one so the photos the owner uploaded stay put.
  const packs = parsePartyPacks(settings.partyPacks);
  result.partyPacks = serializePartyPacks(
    packs.map((pack) => {
      const defaultIndex = DEFAULT_PARTY_PACKS.findIndex((item) => item.title === pack.title);
      if (defaultIndex < 0) return pack;
      const translated = copy.packs[defaultIndex];
      if (!translated) return pack;
      const fallback = DEFAULT_PARTY_PACKS[defaultIndex];

      return {
        ...pack,
        title: keepOrTranslate(pack.title, fallback.title, translated.title),
        detail: keepOrTranslate(pack.detail, fallback.detail, translated.detail),
      };
    }),
  );

  return result;
}

/** Language metadata for a stored cookie value, falling back to Persian. */
export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
