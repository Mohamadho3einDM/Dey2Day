# Dey2day — آرشیو قنادی دی

وب‌سایت رسمی و آرشیوی قنادی **دی**؛ کاملاً فارسی و راست‌به‌چپ، ساخته‌شده با Next.js (App Router)،
TypeScript، Tailwind CSS v4، پایگاه‌دادهٔ Cloudflare D1 و ImageKit برای تصاویر.

Dey2day یک فروشگاه اینترنتی نیست؛ یک پلتفرم ارائه و بایگانی محصولات است: هر کیک، نان، شیرینی یا
کوکی با تاریخ پخت، مواد اولیه، داستان پخت و گالری تصویر/ویدیو ثبت می‌شود.

---

## اجرا

نیازمندی: **Node.js 20.9 یا جدیدتر**. با npm یا Bun اجرا می‌شود.

```sh
cd dey2day
npm install
npm run dev
```

`next dev` دیتابیس D1 محلی را از `wrangler.jsonc` می‌خواند (با
`initOpenNextCloudflareForDev` در `next.config.ts`)، پس سرویس بیرونی لازم نیست و داده‌ها در
`.wrangler/state` نگه داشته می‌شوند.

سایت روی <http://127.0.0.1:3000> بالا می‌آید.

- خانه: `/`
- آرشیو محصولات: `/catalog`
- صفحهٔ محصول: `/products/[slug]`
- پنل مدیریت: `/admin` (ورود از `/admin/login`)

### ساخت نسخهٔ نهایی

```sh
npm run build
```

بیلد پروژه با webpack انجام می‌شود (`next build --webpack`) چون خروجی Turbopack در Next 16 با
آداپتور OpenNext سازگار نیست.

> `next start` تنها کافی نیست: برنامه به binding D1 نیاز دارد. برای اجرای نسخهٔ بیلدشده
> روی runtime واقعی Workers، از همان محیط Wrangler استفاده کنید:
>
> ```sh
> npm run cf:build
> npx wrangler dev --config wrangler.jsonc
> ```
>
> برای اجرا روی میزبان Node بدون Cloudflare، لایهٔ داده باید به یک دیتابیس و فضای ذخیره‌سازی
> معمولی (PostgreSQL/S3) منتقل شود؛ همهٔ کوئری‌ها در `lib/products.ts` و آپلود در
> `app/api/admin/upload/route.ts` متمرکزند.

---

## ورود به پنل مدیریت

گذرواژه از متغیر محیطی `ADMIN_PASSWORD` خوانده می‌شود. فایل `.env.local` در همین پوشه از پیش
ساخته شده است:

```env
ADMIN_PASSWORD=dey2day
AUTH_SECRET=<یک رشتهٔ تصادفی>
```

برای تغییر گذرواژه، وارد پنل شوید و در «تنظیمات سایت» کارت «رمز پنل ادمین» را پر کنید. رمز تازه
به‌صورت هش PBKDF2 در D1 ذخیره می‌شود و از آن به بعد مقدار `ADMIN_PASSWORD` نادیده گرفته می‌شود.
(پیش از نخستین تغییر می‌توانید `ADMIN_PASSWORD` را هم عوض کنید.) نشست مدیر با
کوکی HttpOnly امضاشده (HMAC-SHA256) نگه داشته می‌شود و ۱۲ ساعت اعتبار دارد.

> برای استقرار واقعی حتماً `ADMIN_PASSWORD` و `AUTH_SECRET` را از فایل env حذف و در محیط
> میزبانی تنظیم کنید؛ روی Cloudflare این دو به‌صورت Secret خود Worker (`wrangler secret put` یا
> Secrets در پنل) تعریف می‌شوند.

---

## قابلیت‌ها

### سایت عمومی

- **خانه:** هیروی برند Dey2day (Playfair Display) و نام فارسی، بخش «منتخب امروز»، دسته‌بندی‌ها،
  داستان آشپزخانه و قفسهٔ دستورهای آرشیوی.
- **آرشیو:** شبکهٔ محصولات با جست‌وجوی زنده (نام، مواد اولیه، داستان)، فیلتر دسته‌بندی و
  فیلتر وضعیت (فعال / آرشیوی). وضعیت فیلترها در URL ذخیره می‌شود.
- **صفحهٔ محصول:** گالری اسلایدی تصویر و ویدیو (یوتیوب، ویمئو، فایل mp4)، توضیحات غنی، تاریخ پخت
  شمسی، مواد اولیه، داستان پخت و نشان «Archived Recipe» برای دستورهای آرشیوی.

### پنل مدیریت (`/admin`)

- ورود امن با کوکی امضاشده و محدودیت تلاش ناموفق.
- داشبورد با آمار و فهرست کامل محصولات.
- ساخت، ویرایش و حذف محصول.
- ویرایشگر متن غنی برای توضیحات.
- آپلود چند تصویر هم‌زمان (JPG/PNG/WebP/GIF/AVIF تا ۸ مگابایت) و افزودن لینک ویدیو.
- مرتب‌سازی رسانه‌ها، تاریخ پخت (میلادی؛ نمایش شمسی)، مواد اولیه و تاریخچهٔ پخت.
- کلید تغییر وضعیت بین **فعال** و **آرشیوی** بدون حذف محصول.

---

## ساختار پروژه

```
dey2day/
├─ app/
│  ├─ (site)/                     # پوستهٔ عمومی: هدر و فوتر
│  │  ├─ page.tsx                 # خانه
│  │  ├─ catalog/page.tsx         # آرشیو + فیلترها
│  │  └─ products/[slug]/page.tsx # جزئیات محصول
│  ├─ admin/
│  │  ├─ login/                   # ورود مدیر
│  │  └─ (panel)/                 # پنل محافظت‌شده + داشبورد + CRUD
│  ├─ api/
│  │  ├─ products/                # API عمومی خواندن
│  │  └─ admin/{login,logout,products,upload}
│  ├─ globals.css                 # توکن‌های رنگ، تایپوگرافی و کلاس‌های پایه
│  └─ layout.tsx                  # <html lang="fa" dir="rtl"> + فونت‌ها
├─ components/                    # هدر، فوتر، کارت، گالری، فیلترها، فرم ادمین…
├─ lib/
│  ├─ schema.ts                   # اسکیمای D1
│  ├─ cloudflare.ts               # دسترسی به binding D1 (و کلید ImageKit)
│  ├─ db.ts                       # bootstrap دیتابیس و seed اولیه
│  ├─ seed-data.ts                # ۸ محصول نمونه با محتوای فارسی
│  ├─ products.ts                 # کوئری‌ها و CRUD
│  ├─ auth.ts                     # نشست و گذرواژهٔ مدیر
│  └─ validation.ts               # اعتبارسنجی ورودی محصول
├─ public/images/                 # عکس‌های آرشیو
├─ wrangler.jsonc        # binding D1 و vars برای Workers
└─ .wrangler/state/               # دادهٔ محلی D1 (خودکار ساخته می‌شود)
```

---

## پایگاه‌داده

Cloudflare D1 (SQLite مدیریت‌شده). اسکیما در `lib/schema.ts` است و در نخستین درخواست، جدول‌ها
ساخته و ۸ محصول نمونه درج می‌شوند. محلی، D1 با Wrangler/Miniflare شبیه‌سازی می‌شود.

```sql
products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE,
  title TEXT,
  description TEXT,          -- HTML ویرایش‌شده با ویرایشگر غنی
  category TEXT,
  baking_date TEXT,          -- YYYY-MM-DD
  baking_history TEXT,
  ingredients TEXT,          -- هر ماده در یک خط
  is_archived INTEGER,       -- 0 | 1
  is_featured INTEGER,       -- 0 | 1
  created_at TEXT,
  updated_at TEXT
)

media (
  id TEXT PRIMARY KEY,
  product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('image','video')),
  url TEXT,
  sort_order INTEGER,
  created_at TEXT
)
```

برای بازگرداندن آرشیو به حالت اولیه در محیط محلی، پوشهٔ `.wrangler/state` را پاک کنید.

### API

| متد | مسیر | دسترسی | کار |
| --- | --- | --- | --- |
| GET | `/api/products?q=&category=&status=&featured=&limit=` | عمومی | فهرست محصولات |
| POST | `/api/admin/login` | عمومی | ورود و ساخت نشست |
| POST | `/api/admin/logout` | عمومی | خروج |
| GET / POST | `/api/admin/products` | مدیر | فهرست کامل / ساخت محصول |
| GET / PATCH / DELETE | `/api/admin/products/[id]` | مدیر | خواندن / ویرایش یا تغییر وضعیت / حذف |
| POST | `/api/admin/upload` | مدیر | آپلود چند تصویر به ImageKit |

---

## مدیریت محتوا (بدون کدنویسی)

برای اضافه‌کردن کیک جدید، تاریخچهٔ پخت یا عکس لازم نیست فایل یا کدی عوض شود:

1. به `/admin` بروید و با `ADMIN_PASSWORD` وارد شوید.
2. در «محصولات» → «محصول جدید» عنوان، دسته، تاریخ پخت، مواد اولیه، توضیحات و عکس‌ها را وارد کنید.
3. در «تنظیمات» متن‌های سایت، راه‌های تماس، اسلایدهای هیرو، پک‌های مجالس (با عکس‌های هر پک) و
   **تم فصلی** ویرایش می‌شوند.

> چرا `products.json` استفاده نشد: با فایل ثابت، پنل ادمین و آپلود عکس کار نمی‌کند و هر تغییر نیاز به commit
> دارد. پنل داخلی همان کارکرد یک CMS را دارد، بدون حساب و سرویس بیرونی. اگر بعداً Sanity/Strapi خواستید،
> فقط `lib/products.ts` و `lib/settings.ts` باید به آن سرویس وصل شوند؛ بقیهٔ سایت تغییری نمی‌خواهد.

سایت ویترینی است: سبد خرید، پرداخت و حساب کاربری مشتری ندارد. دکمهٔ اصلی تماس، واتساپ/تلفن است
(دکمهٔ شناور روی همهٔ صفحه‌ها + دکمه‌های بخش پک‌ها و فوتر).

### تم فصلی (یلدا / کریسمس / نوروز)

در «تنظیمات سایت» → «تم فصلی سایت» یکی از چهار گزینه را انتخاب و ذخیره کنید؛ تغییر بلافاصله روی
همهٔ صفحه‌ها اعمال می‌شود:

| تم | پوسته | المان‌های سه‌بعدی |
| --- | --- | --- |
| تم همیشگی | بنفش همیشگی سایت | — |
| شب یلدا | اناری، طلایی و آسمان شب | انار براق، خوشهٔ دانهٔ انار، ستارهٔ طلایی |
| کریسمس | سبز کاج، سرخ توت و طلا | توپ کریسمس، ستاره، دانهٔ برف |
| نوروز | فیروزه، طلا و سبزه | تخم‌مرغ‌رنگی، سبزهٔ نوروزی |

تعریف تم‌ها در `lib/seasonal-theme.ts` است (اگر تم تازه‌ای خواستید) و رنگ‌ها و انیمیشن المان‌ها در
انتهای `app/globals.css` (بخش «Seasonal themes»). المان‌ها با SVG و گرادیان ساخته شده‌اند، پس عکس
اضافه‌ای لازم نیست و در حالت «کاهش حرکت» سیستم، انیمیشن‌ها خاموش می‌شوند.

### لایهٔ متحرک

`components/seasonal-fall.tsx` یک بوم (canvas) تمام‌صفحه است که روی محتوا می‌افتد و با هر تم حرکت
مناسب همان مناسبت را نشان می‌دهد:

- **یلدا:** دانه‌های انار می‌بارند و هر چند ثانیه یک انار کامل از بالا می‌آید و وسط صفحه به دانه باز می‌شود.
- **کریسمس:** دانه‌های برف، با چند دانهٔ شش‌پر بزرگ‌تر، آرام می‌بارند.
- **نوروز:** اجزای سفرهٔ هفت‌سین (تخم‌مرغ رنگی، سبزه، سیب، ماهی، سکه و سنبل) از بالای صفحه می‌ریزند.

بوم `pointer-events: none` است (هیچ کلیکی را نمی‌گیرد)، `z-index: 20` دارد (زیر هدر و دکمهٔ شناور)،
وقتی تب مخفی شود حلقهٔ انیمیشن متوقف می‌شود و با `prefers-reduced-motion` کلاً خاموش است. شدت و
تعداد ذره‌ها با اندازهٔ صفحه تنظیم می‌شود (۴۰ تا ۱۳۰ ذره).

## تصاویر: ImageKit

آپلود تصویر از پنل ادمین مستقیم به ImageKit می‌رود و آدرس CDN آن ذخیره می‌شود. R2 یا هیچ فضای
ذخیره‌سازی دیگری لازم نیست.

- `IMAGEKIT_PRIVATE_KEY` (Secret): از داشبورد ImageKit → Developer options → API keys (Private key).
- `IMAGEKIT_FOLDER` (اختیاری): پوشهٔ مقصد تصاویر، پیش‌فرض `/dey2day`.

روی Cloudflare: `npx wrangler secret put IMAGEKIT_PRIVATE_KEY`.
برای اجرای محلی: همین متغیر را در فایل `.dev.vars` بگذارید (این فایل commit نمی‌شود).

## استقرار روی Cloudflare

این پروژه یک اپلیکیشن کامل Next.js است (پنل ادمین، API، دیتابیس D1)، پس با Static Export و پوشهٔ
`out` منتشر نمی‌شود. آداپتر `@opennextjs/cloudflare` آن را به یک Cloudflare Worker با فایل‌های
استاتیک تبدیل می‌کند و همهٔ قابلیت‌ها سر جای خودشان می‌مانند.

> این نسخهٔ آداپتر روی **Cloudflare Workers** منتشر می‌شود (Worker + Assets)، نه Cloudflare Pages.
> مسیرهای `out/` و `.vercel/output/static` به این پروژه مربوط نیستند.

### یک‌بار: ساخت منابع

```bash
npx wrangler login
npx wrangler d1 create dey2day-db          # id خروجی را در wrangler.jsonc جای‌گذاری کنید
npx wrangler r2 bucket create dey2day-files
```

### یک‌بار: گذاشتن Secretها

```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put AUTH_SECRET
```

### انتشار

```bash
npm run cf:deploy     # بیلد OpenNext + انتشار روی Cloudflare
npm run cf:preview    # پیش‌نمایش بیلد نهایی روی workerd
```

### انتشار خودکار از GitHub

در داشبورد Cloudflare: Workers & Pages → Create → Workers → Connect to Git، مخزن `Dey2Day` را
انتخاب کنید و این مقادیر را بگذارید:

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy`
- Build variable: `NEXT_PUBLIC_SITE_URL` = آدرس نهایی سایت

binding `DB` (D1) در `wrangler.jsonc` تعریف شده است؛ فقط کافی است دیتابیس را از قبل ساخته باشید
و `IMAGEKIT_PRIVATE_KEY` را به‌صورت Secret بگذارید. جدول‌های D1 در نخستین درخواست خودکار ساخته و با ۸ محصول نمونه پر می‌شوند؛
بعد از بازکردن سایت، از پنل ادمین محتوای واقعی را جای نمونه‌ها بگذارید.

## نکته‌های استقرار

- **آپلود فایل:** تصاویر با کلید خصوصی سرور به ImageKit می‌روند و آدرس CDN آن‌ها در دیتابیس
  ذخیره می‌شود؛ نه فایل‌سیستم پایدار لازم است، نه باکت R2.
- **پایگاه‌داده:** D1 با binding `DB`. همهٔ کوئری‌ها در `lib/products.ts` جمع شده‌اند؛ برای مهاجرت
  به PostgreSQL/Supabase فقط همین لایه تغییر می‌کند.
- **Cloudflare Workers:** بیلد نهایی را با `npm run build` (webpack) و سپس `npm run cf:build`
  بسازید. Worker به binding `DB` (D1) و Secretهای `ADMIN_PASSWORD`، `AUTH_SECRET` و
  `IMAGEKIT_PRIVATE_KEY` نیاز دارد.
- پیش از انتشار، `ADMIN_PASSWORD` قوی و `AUTH_SECRET` تصادفی تنظیم کنید و دسترسی `/admin` را
  در صورت نیاز با فایروال یا Basic Auth اضافه محافظت کنید.
