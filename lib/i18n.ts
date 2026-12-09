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
  },
  ar: {
    text: {
      brandName: "حلويات دي",
      tagline: "أرشيف المذاق",
      heroIntro:
        "الأرشيف الحيّ لحلويات دي، حيث يُحفظ كل كيك وخبز مع تاريخ خبزه ومكوّناته وقصته. بعض الوصفات ما زالت تُخبز كل يوم، وبعضها يبقى حيًّا في هذه الصفحات فقط.",
      heroEyebrow: "تأسست ١٣٩٨ — طهران",
      featuredEyebrow: "Featured Today",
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
      atelierEyebrow: "The Atelier",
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
  },
};

function keepOrTranslate(stored: string, faDefault: string, translated: string): string {
  return stored.trim() === faDefault.trim() ? translated : stored;
}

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
    const translated = copy.text[key];
    if (translated !== undefined) {
      result[key] = keepOrTranslate(settings[key], DEFAULT_SETTINGS[key], translated);
    }
  }

  if (settings.heroSlides.trim() === serializeHeroSlides(DEFAULT_HERO_SLIDES).trim()) {
    result.heroSlides = serializeHeroSlides(copy.slides);
  }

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
