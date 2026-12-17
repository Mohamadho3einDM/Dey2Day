import type { Locale } from "./i18n";

export interface JournalPost {
  slug: string;
  publishedAt: string;
  cover: string;
  title: Record<Locale, string>;
  excerpt: Record<Locale, string>;
  body: Record<Locale, string[]>;
}

export const JOURNAL_POSTS: JournalPost[] = [
  {
    slug: "why-we-archive-recipes",
    publishedAt: "2026-01-12",
    cover: "/images/violet-cake.jpg",
    title: {
      fa: "چرا دستورها را آرشیو می‌کنیم",
      en: "Why we archive our recipes",
      ar: "لماذا نؤرشف وصفاتنا",
    },
    excerpt: {
      fa: "یک دستور که دیگر پخته نمی‌شود، از یاد نمی‌رود؛ در دفتر قنادی می‌ماند تا روزی دوباره برگردد.",
      en: "A recipe that is no longer baked is not forgotten. It stays in the bakery notebook until it returns.",
      ar: "وصفة لم تعد تُخبز لا تُنسى. تبقى في دفتر الحلوى حتى تعود.",
    },
    body: {
      fa: [
        "قنادی دی سال ۱۳۹۸ با یک ویترین کوچک و سه دستور شروع شد. از همان روز اول، هر محصول را در دفتری ثبت کردیم: چه روزی پخته شد، با چه موادی، و چه چیزی در آشپزخانه گذشت.",
        " بعضی دستورها فصل دارند و برای همیشه نمی‌مانند. به‌جای فراموش‌کردن آن‌ها، آرشیو می‌کنیم تا روزی دوباره برگردند.",
        "این صفحه‌ها همان دفتر ماست: تاریخ پخت، مواد اولیه و داستان هر دستور، هم برای مشتری‌های امروز و هم برای روزهای آینده.",
      ],
      en: [
        "Dey Bakery began in 1398 with a small shop window and three recipes. From the first day, every product was recorded in a notebook: the day it was baked, the ingredients it used, and what happened in the kitchen.",
        "Some recipes have a season and do not last forever. Instead of forgetting them, we archive them so they can return one day.",
        "These pages are that notebook: baking date, ingredients and the story of every recipe, for today's customers and for the days ahead.",
      ],
      ar: [
        "بدأت حلويات دي عام ١٣٩٨ بواجهة صغيرة وثلاث وصفات. ومن اليوم الأول سجّلنا كل منتج في دفتر: يوم خبزه، ومكوّناته، وما جرى في المطبخ.",
        "بعض الوصفات لها موسم ولا تدوم للأبد. وبدلًا من نسيانها نؤرشفها لتعود يومًا ما.",
        "هذه الصفحات هي ذلك الدفتر: تاريخ الخبز، المكوّنات وقصة كل وصفة، لعملاء اليوم وللأيام القادمة.",
      ],
    },
  },
  {
    slug: "saffron-pistachio-cookie-notes",
    publishedAt: "2026-02-03",
    cover: "/images/pistachio-cookies.jpg",
    title: {
      fa: "یادداشت‌های کوکی زعفرانی پسته‌ای",
      en: "Notes on the saffron pistachio cookie",
      ar: "ملاحظات كوكيّ الزعفران والفستق",
    },
    excerpt: {
      fa: "خمیر یک شب در یخچال می‌خوابد تا عطر زعفران بنشیند و لبهٔ کوکی ترد و میانهٔ آن نرم شود.",
      en: "The dough rests overnight so the saffron aroma settles and the cookie turns crisp at the edge and soft in the middle.",
      ar: "ترتاح العجينة ليلة كاملة ليثبت عطر الزعفران ويصبح الكوكيّ مقرمشًا على الحافة وناعمًا في الوسط.",
    },
    body: {
      fa: [
        "کوکی زعفرانی پسته‌ای با پستهٔ کرمان و زعفران قائنات پخته می‌شود. خمیر یک شب در یخچال می‌خوابد تا عطر زعفران بنشیند.",
        "روی هر کوکی چند تکهٔ کامل پسته می‌نشیند؛ نه پودر، نه رنگ. زعفران فقط در گلاب دم می‌شود.",
        "این دستور هنوز هر روز پخته می‌شود و یکی از همین دستورهای زندهٔ آرشیو ماست.",
      ],
      en: [
        "The saffron pistachio cookie is baked with Kerman pistachios and Qaenat saffron. The dough rests overnight in the fridge so the saffron aroma settles.",
        "A few whole pistachio pieces sit on top of each cookie — no powder, no colouring. The saffron is steeped only in rosewater.",
        "This recipe is still baked every day and is one of the living recipes in our archive.",
      ],
      ar: [
        "يُخبز كوكيّ الزعفران والفستق بالفستق من كرمان والزعفران من قائنات. ترتاح العجينة ليلة في الثلاجة ليثبت عطر الزعفران.",
        "توضع بضعة قطع كاملة من الفستق على كل كوكيّ — لا بودرة، لا لون. يُنقع الزعفران في ماء الورد فقط.",
        "ما زالت هذه الوصفة تُخبز كل يوم وهي إحدى الوصفات الحيّة في أرشيفنا.",
      ],
    },
  },
  {
    slug: "packs-for-celebrations",
    publishedAt: "2026-03-15",
    cover: "/images/party-packs.webp",
    title: {
      fa: "پک‌های مجالس و ایونت",
      en: "Packs for celebrations and events",
      ar: "باقات المناسبات والفعاليّات",
    },
    excerpt: {
      fa: "از جعبهٔ هدیهٔ کوچک تا سفارش حجمی برای ایونت؛ تعداد، بسته‌بندی و کارت اختصاصی را با هم هماهنگ می‌کنیم.",
      en: "From a small gift box to volume orders for events, we arrange quantity, packaging and a custom card together.",
      ar: "من صندوق هدايا صغير إلى طلبات كبيرة للفعاليّات، ننسّق الكمية والتغليف والبطاقة الخاصة معًا.",
    },
    body: {
      fa: [
        "برای تولد، دورهمی، مراسم کاری و هر مناسبتی که دوست دارید شیرینی‌اش از آشپزخانهٔ دی بیاید، پک‌های آماده داریم.",
        "از جعبهٔ هدیهٔ کوچک تا سفارش حجمی برای ایونت، تعداد، بسته‌بندی و کارت اختصاصی را با هم هماهنگ می‌کنیم.",
        "سفارش پک‌ها با هماهنگی ۴۸ ساعته و تحویل در تهران انجام می‌شود.",
      ],
      en: [
        "For birthdays, gatherings, work ceremonies and any occasion where you would like the sweets to come from the Dey kitchen, we have ready-made packs.",
        "From a small gift box to volume orders for events, we arrange the quantity, packaging and custom card together.",
        "Pack orders are arranged 48 hours ahead and delivered in Tehran.",
      ],
      ar: [
        "لأعياد الميلاد واللقاءات والمناسبات المهنية وكل مناسبة تحبّون أن تأتي حلوياتها من مطبخ دي، لدينا باقات جاهزة.",
        "من صندوق هدايا صغير إلى طلبات كبيرة للفعاليّات، ننسّق الكمية والتغليف والبطاقة الخاصة معًا.",
        "تُرتَّب طلبات الباقات قبل ٤٨ ساعة وتُسلَّم في طهران.",
      ],
    },
  },
];

export function getJournalPost(slug: string): JournalPost | null {
  return JOURNAL_POSTS.find((post) => post.slug === slug) ?? null;
}
