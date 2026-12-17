import { getDb } from "./db";
import type { Locale } from "./i18n";
import type { JournalInput } from "./types";

export interface JournalPost {
  id: string;
  slug: string;
  publishedAt: string;
  cover: string;
  title: Record<Locale, string>;
  excerpt: Record<Locale, string>;
  body: Record<Locale, string[]>;
}

interface SeedJournalPost {
  slug: string;
  publishedAt: string;
  cover: string;
  title: Record<Locale, string>;
  excerpt: Record<Locale, string>;
  body: Record<Locale, string[]>;
}

const SEED_POSTS: SeedJournalPost[] = [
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

interface JournalRow {
  id: string;
  slug: string;
  published_at: string;
  cover: string;
  title_fa: string;
  title_en: string;
  title_ar: string;
  excerpt_fa: string;
  excerpt_en: string;
  excerpt_ar: string;
  body_fa: string;
  body_en: string;
  body_ar: string;
  created_at: string;
  updated_at: string;
}

function splitBody(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function mapRow(row: JournalRow): JournalPost {
  const titleFa = row.title_fa || "";
  const titleEn = row.title_en || titleFa;
  const titleAr = row.title_ar || titleFa;
  const excerptFa = row.excerpt_fa || "";
  const excerptEn = row.excerpt_en || excerptFa;
  const excerptAr = row.excerpt_ar || excerptFa;
  const bodyFa = row.body_fa || "";
  const bodyEn = row.body_en || bodyFa;
  const bodyAr = row.body_ar || bodyFa;

  return {
    id: row.id,
    slug: row.slug,
    publishedAt: row.published_at,
    cover: row.cover,
    title: { fa: titleFa, en: titleEn, ar: titleAr },
    excerpt: { fa: excerptFa, en: excerptEn, ar: excerptAr },
    body: {
      fa: splitBody(bodyFa),
      en: splitBody(bodyEn),
      ar: splitBody(bodyAr),
    },
  };
}

export async function ensureJournalTable(): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS journal_posts (
        id VARCHAR(36) PRIMARY KEY,
        slug VARCHAR(191) NOT NULL UNIQUE,
        published_at VARCHAR(32) NOT NULL,
        cover VARCHAR(500) NOT NULL,
        title_fa TEXT NOT NULL,
        title_en TEXT NOT NULL,
        title_ar TEXT NOT NULL,
        excerpt_fa TEXT NOT NULL,
        excerpt_en TEXT NOT NULL,
        excerpt_ar TEXT NOT NULL,
        body_fa TEXT NOT NULL,
        body_en TEXT NOT NULL,
        body_ar TEXT NOT NULL,
        created_at VARCHAR(40) NOT NULL,
        updated_at VARCHAR(40) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    )
    .run();

  // Existing tables from an earlier (latin1) create must be converted,
  // otherwise Persian text fails to insert.
  await db
    .prepare("ALTER TABLE journal_posts CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
    .run()
    .catch(() => {});

  const countRow = await db
    .prepare("SELECT COUNT(*) AS c FROM journal_posts")
    .first<{ c: number }>();
  const count = Number(countRow?.c ?? 0);

  if (count === 0) {
    const seeded = await db
      .prepare("SELECT value FROM settings WHERE `key` = ?")
      .bind("journal_seeded")
      .first<{ value: string }>();

    if (!seeded) {
      const now = new Date().toISOString();
      for (const post of SEED_POSTS) {
        await db
          .prepare(
            `INSERT INTO journal_posts
             (id, slug, published_at, cover, title_fa, title_en, title_ar,
              excerpt_fa, excerpt_en, excerpt_ar, body_fa, body_en, body_ar,
              created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            post.slug,
            post.publishedAt,
            post.cover,
            post.title.fa,
            post.title.en,
            post.title.ar,
            post.excerpt.fa,
            post.excerpt.en,
            post.excerpt.ar,
            post.body.fa.join("\n\n"),
            post.body.en.join("\n\n"),
            post.body.ar.join("\n\n"),
            now,
            now,
          )
          .run();
      }

      await db
        .prepare(
          `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(\`key\`) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        )
        .bind("journal_seeded", "1", now)
        .run();
    }
  }
}

export async function listJournalPosts(): Promise<JournalPost[]> {
  await ensureJournalTable();
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT * FROM journal_posts ORDER BY published_at DESC, created_at DESC")
    .all<JournalRow>();
  return results.map(mapRow);
}

export async function getJournalPost(slug: string): Promise<JournalPost | null> {
  await ensureJournalTable();
  const db = await getDb();
  const row = await db
    .prepare("SELECT * FROM journal_posts WHERE slug = ?")
    .bind(slug)
    .first<JournalRow>();
  return row ? mapRow(row) : null;
}

export async function getJournalPostById(id: string): Promise<JournalPost | null> {
  await ensureJournalTable();
  const db = await getDb();
  const row = await db
    .prepare("SELECT * FROM journal_posts WHERE id = ?")
    .bind(id)
    .first<JournalRow>();
  return row ? mapRow(row) : null;
}

async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  const db = await getDb();
  let candidate = base;
  let attempt = 2;
  for (;;) {
    const existing = await db
      .prepare("SELECT id FROM journal_posts WHERE slug = ? AND id <> ?")
      .bind(candidate, exceptId ?? "")
      .first<{ id: string }>();
    if (!existing) return candidate;
    candidate = `${base}-${attempt}`;
    attempt += 1;
  }
}

export async function createJournalPost(input: JournalInput): Promise<JournalPost> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const slug = await uniqueSlug(input.slug);

  await db
    .prepare(
      `INSERT INTO journal_posts
       (id, slug, published_at, cover, title_fa, title_en, title_ar,
        excerpt_fa, excerpt_en, excerpt_ar, body_fa, body_en, body_ar,
        created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      slug,
      input.publishedAt,
      input.cover,
      input.titleFa,
      input.titleEn,
      input.titleAr,
      input.excerptFa,
      input.excerptEn,
      input.excerptAr,
      input.bodyFa,
      input.bodyEn,
      input.bodyAr,
      now,
      now,
    )
    .run();

  const created = await getJournalPostById(id);
  if (!created) throw new Error("ژورنال ساخته شد اما بازیابی نشد.");
  return created;
}

export async function updateJournalPost(
  id: string,
  input: JournalInput,
): Promise<JournalPost | null> {
  const db = await getDb();
  const existing = await db
    .prepare("SELECT id FROM journal_posts WHERE id = ?")
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return null;

  const slug = await uniqueSlug(input.slug, id);
  const now = new Date().toISOString();

  await db
    .prepare(
      `UPDATE journal_posts SET
         slug = ?, published_at = ?, cover = ?,
         title_fa = ?, title_en = ?, title_ar = ?,
         excerpt_fa = ?, excerpt_en = ?, excerpt_ar = ?,
         body_fa = ?, body_en = ?, body_ar = ?,
         updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      slug,
      input.publishedAt,
      input.cover,
      input.titleFa,
      input.titleEn,
      input.titleAr,
      input.excerptFa,
      input.excerptEn,
      input.excerptAr,
      input.bodyFa,
      input.bodyEn,
      input.bodyAr,
      now,
      id,
    )
    .run();

  return getJournalPostById(id);
}

export async function deleteJournalPost(id: string): Promise<boolean> {
  const existing = await getJournalPostById(id);
  if (!existing) return false;
  const db = await getDb();
  await db.prepare("DELETE FROM journal_posts WHERE id = ?").bind(id).run();
  return true;
}