-- ---------------------------------------------------------------------------
-- قنادی دی — دیتابیس کامل و پاک (MySQL 8، utf8mb4)
-- ---------------------------------------------------------------------------
-- این فایل هم ساختار جدول‌ها را می‌سازد و هم داده‌های نمونه را می‌ریزد.
-- برای نصب: یک دیتابیس خالی بسازید و همین فایل را در آن اجرا کنید.
--   mysql -u USER -p DBNAME < dey2day.sql
-- اگر دیتابیس از قبل جدول دارد، ابتدا پاک می‌شود (DROP TABLE) و بعد از نو ساخته می‌شود.
--
-- هش‌نکتهٔ امنیتی مهم:
-- این ریپو عمومی است. هیچ هش گذرواژه و هیچ دادهٔ شخصی واقعی نباید اینجا
-- باشد. خط settings برای admin_password_hash هش ساختگی دارد و در نصب واقعی
-- باید عوض شود یا ردیفش حذف شود تا ADMIN_PASSWORD از env خوانده شود.
-- ---------------------------------------------------------------------------

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `expense_categories`;
DROP TABLE IF EXISTS `expenses`;
DROP TABLE IF EXISTS `payment_allocations`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `invoice_items`;
DROP TABLE IF EXISTS `invoices`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `settings`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `media`;
DROP TABLE IF EXISTS `products`;
DROP VIEW IF EXISTS `v_monthly_revenue`;
DROP VIEW IF EXISTS `v_product_sales`;
DROP VIEW IF EXISTS `v_customer_summary`;
DROP VIEW IF EXISTS `v_invoice_balances`;

-- آرشیو محصولات قنادی: متن‌های تحریریه، تاریخ پخت و وضعیت انتشار
CREATE TABLE `products` (
  id                 VARCHAR(64) NOT NULL,
  slug               VARCHAR(191) NOT NULL,
  title              VARCHAR(255) NOT NULL,
  description        TEXT NOT NULL,
  category           VARCHAR(191) NOT NULL,
  baking_date        VARCHAR(32) NULL,
  baking_history     TEXT NOT NULL,
  ingredients        TEXT NOT NULL,
  is_archived        TINYINT(1) NOT NULL DEFAULT 0,
  is_featured        TINYINT(1) NOT NULL DEFAULT 0,
  sale_price         BIGINT NOT NULL DEFAULT 0,
  unit               VARCHAR(32) NOT NULL DEFAULT 'عدد',
  sku                VARCHAR(64) NOT NULL DEFAULT '',
  created_at         VARCHAR(32) NOT NULL,
  updated_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_slug (slug),
  KEY idx_products_archived (is_archived),
  KEY idx_products_category (category),
  KEY idx_products_baking_date (baking_date),
  KEY idx_products_featured (is_featured),
  CONSTRAINT chk_products_flags CHECK (is_archived IN (0, 1) AND is_featured IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- عکس و ویدیوهای هر محصول، با ترتیب نمایش
CREATE TABLE `media` (
  id                 VARCHAR(64) NOT NULL,
  product_id         VARCHAR(64) NOT NULL,
  type               VARCHAR(16) NOT NULL,
  url                TEXT NOT NULL,
  sort_order         INT NOT NULL DEFAULT 0,
  created_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_media_product (product_id, sort_order),
  CONSTRAINT chk_media_type CHECK (type IN ('image', 'video')),
  CONSTRAINT fk_media_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- دسته‌بندی‌های ویترین؛ ترتیب و فعال بودن هر دسته
CREATE TABLE `categories` (
  id                 VARCHAR(64) NOT NULL,
  name               VARCHAR(191) NOT NULL,
  is_active          TINYINT(1) NOT NULL DEFAULT 1,
  sort_order         INT NOT NULL DEFAULT 0,
  created_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name),
  CONSTRAINT chk_categories_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- متن‌ها و تنظیمات سایت، هر کلید یک مقدار
CREATE TABLE `settings` (
  `key`              VARCHAR(191) NOT NULL,
  value              TEXT NOT NULL,
  updated_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- مشتریان ثابت با کد یکتا (C-1001 و بعد از آن)
CREATE TABLE `customers` (
  id                 VARCHAR(64) NOT NULL,
  code               VARCHAR(32) NOT NULL DEFAULT '',
  name               VARCHAR(191) NOT NULL,
  phone              VARCHAR(64) NOT NULL DEFAULT '',
  address            TEXT NOT NULL,
  note               TEXT NOT NULL,
  created_at         VARCHAR(32) NOT NULL,
  updated_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_customers_name (name),
  KEY idx_customers_code (code),
  KEY idx_customers_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- فاکتورهای فروش؛ عنوان و قیمت اقلام همیشه در invoice_items می‌ماند
CREATE TABLE `invoices` (
  id                 VARCHAR(64) NOT NULL,
  number             BIGINT NOT NULL,
  customer_id        VARCHAR(64) NULL,
  customer_name      VARCHAR(191) NOT NULL,
  customer_code      VARCHAR(32) NOT NULL DEFAULT '',
  customer_phone     VARCHAR(64) NOT NULL DEFAULT '',
  issue_date         VARCHAR(32) NOT NULL,
  note               TEXT NOT NULL,
  subtotal           BIGINT NOT NULL DEFAULT 0,
  discount           BIGINT NOT NULL DEFAULT 0,
  tax                BIGINT NOT NULL DEFAULT 0,
  total              BIGINT NOT NULL DEFAULT 0,
  previous_balance   BIGINT NOT NULL DEFAULT 0,
  carry_previous     BIGINT NOT NULL DEFAULT 0,
  status             VARCHAR(16) NOT NULL DEFAULT 'issued',
  created_at         VARCHAR(32) NOT NULL,
  updated_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoices_number (number),
  KEY idx_invoices_issue_date (issue_date),
  KEY idx_invoices_status (status),
  KEY idx_invoices_customer (customer_id),
  CONSTRAINT chk_invoices_status CHECK (status IN ('draft', 'registered', 'issued', 'delivered', 'debt', 'settled', 'canceled')),
  CONSTRAINT chk_invoices_carry CHECK (carry_previous IN (0, 1)),
  CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ردیف‌های فاکتور؛ عنوان، واحد و قیمت در لحظهٔ صدور کپی می‌شود
CREATE TABLE `invoice_items` (
  id                 VARCHAR(64) NOT NULL,
  invoice_id         VARCHAR(64) NOT NULL,
  product_id         VARCHAR(64) NULL,
  title              VARCHAR(255) NOT NULL,
  unit               VARCHAR(32) NOT NULL DEFAULT 'عدد',
  quantity           DOUBLE NOT NULL DEFAULT 1,
  unit_price         BIGINT NOT NULL DEFAULT 0,
  discount           BIGINT NOT NULL DEFAULT 0,
  line_total         BIGINT NOT NULL DEFAULT 0,
  sort_order         INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_invoice_items_invoice (invoice_id, sort_order),
  KEY idx_invoice_items_product (product_id),
  CONSTRAINT fk_items_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- دریافت و پرداخت؛ یک پرداخت می‌تواند چند فاکتور را ببندد
CREATE TABLE `payments` (
  id                 VARCHAR(64) NOT NULL,
  direction          VARCHAR(8) NOT NULL,
  amount             BIGINT NOT NULL,
  method             VARCHAR(16) NOT NULL DEFAULT 'cash',
  cheque_number      VARCHAR(64) NOT NULL DEFAULT '',
  cheque_bank        VARCHAR(191) NOT NULL DEFAULT '',
  cheque_owner       VARCHAR(191) NOT NULL DEFAULT '',
  cheque_national_id VARCHAR(32) NOT NULL DEFAULT '',
  cheque_date        VARCHAR(32) NOT NULL DEFAULT '',
  transfer_card      VARCHAR(64) NOT NULL DEFAULT '',
  transfer_tracking  VARCHAR(64) NOT NULL DEFAULT '',
  paid_at            VARCHAR(32) NOT NULL,
  invoice_id         VARCHAR(64) NULL,
  customer_id        VARCHAR(64) NULL,
  title              VARCHAR(255) NOT NULL DEFAULT '',
  note               TEXT NOT NULL,
  created_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_payments_paid_at (paid_at),
  KEY idx_payments_invoice (invoice_id),
  KEY idx_payments_customer (customer_id),
  KEY idx_payments_direction (direction, paid_at),
  CONSTRAINT chk_payments_direction CHECK (direction IN ('in', 'out')),
  CONSTRAINT chk_payments_amount CHECK (amount > 0),
  CONSTRAINT chk_payments_method CHECK (method IN ('cash', 'card', 'transfer', 'cheque', 'other')),
  CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE SET NULL,
  CONSTRAINT fk_payments_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- سهم هر فاکتور از یک پرداخت مشترک
CREATE TABLE `payment_allocations` (
  id                 VARCHAR(64) NOT NULL,
  payment_id         VARCHAR(64) NOT NULL,
  invoice_id         VARCHAR(64) NOT NULL,
  amount             BIGINT NOT NULL,
  created_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_payment_allocations_payment (payment_id),
  KEY idx_payment_allocations_invoice (invoice_id),
  CONSTRAINT chk_alloc_amount CHECK (amount > 0),
  CONSTRAINT fk_alloc_payment FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE CASCADE,
  CONSTRAINT fk_alloc_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- هزینه‌های روزانهٔ قنادی
CREATE TABLE `expenses` (
  id                 VARCHAR(64) NOT NULL,
  title              VARCHAR(255) NOT NULL,
  category           VARCHAR(191) NOT NULL DEFAULT 'سایر',
  amount             BIGINT NOT NULL,
  spent_at           VARCHAR(32) NOT NULL,
  method             VARCHAR(16) NOT NULL DEFAULT 'cash',
  note               TEXT NOT NULL,
  created_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_expenses_spent_at (spent_at),
  KEY idx_expenses_category (category),
  CONSTRAINT chk_expenses_amount CHECK (amount > 0),
  CONSTRAINT chk_expenses_method CHECK (method IN ('cash', 'card', 'transfer', 'cheque', 'other'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- سرفصل‌های هزینه
CREATE TABLE `expense_categories` (
  id                 VARCHAR(64) NOT NULL,
  name               VARCHAR(191) NOT NULL,
  sort_order         INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_expense_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- سفارش‌های کیک و شیرینی، از ثبت تا تحویل
CREATE TABLE `orders` (
  id                 VARCHAR(64) NOT NULL,
  number             BIGINT NOT NULL,
  customer_id        VARCHAR(64) NULL,
  customer_name      VARCHAR(191) NOT NULL,
  customer_phone     VARCHAR(64) NOT NULL DEFAULT '',
  recipient_name     VARCHAR(191) NOT NULL DEFAULT '',
  recipient_phone    VARCHAR(64) NOT NULL DEFAULT '',
  category           VARCHAR(191) NOT NULL DEFAULT '',
  title              VARCHAR(255) NOT NULL,
  flavor             VARCHAR(191) NOT NULL DEFAULT '',
  weight_grams       INT NOT NULL DEFAULT 0,
  layers             INT NOT NULL DEFAULT 1,
  cake_text          VARCHAR(255) NOT NULL DEFAULT '',
  items              MEDIUMTEXT NOT NULL,
  delivery_date      VARCHAR(32) NOT NULL,
  delivery_time      VARCHAR(16) NOT NULL DEFAULT '',
  order_date         VARCHAR(32) NOT NULL DEFAULT '',
  agreed_price       BIGINT NOT NULL DEFAULT 0,
  discount           BIGINT NOT NULL DEFAULT 0,
  with_tax           TINYINT(1) NOT NULL DEFAULT 0,
  deposit            BIGINT NOT NULL DEFAULT 0,
  deposit_method     VARCHAR(16) NOT NULL DEFAULT 'cash',
  carry_previous     BIGINT NOT NULL DEFAULT 0,
  status             VARCHAR(16) NOT NULL DEFAULT 'registered',
  note               TEXT NOT NULL,
  invoice_id         VARCHAR(64) NULL,
  created_at         VARCHAR(32) NOT NULL,
  updated_at         VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_number (number),
  KEY idx_orders_delivery (delivery_date),
  KEY idx_orders_status (status),
  KEY idx_orders_customer (customer_id),
  KEY idx_orders_invoice (invoice_id),
  CONSTRAINT chk_orders_status CHECK (status IN ('registered', 'confirmed', 'preparing', 'ready', 'delivered', 'settled', 'canceled')),
  CONSTRAINT chk_orders_tax CHECK (with_tax IN (0, 1)),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- داده‌ها
-- ---------------------------------------------------------------------------

-- products — 8 رکورد
INSERT INTO `products` (id, slug, title, description, category, baking_date, baking_history, ingredients, is_archived, is_featured, sale_price, unit, sku, created_at, updated_at) VALUES
  ('p-violet-cake', 'kik-banafshe-dey', 'کیک بنفشهٔ دی', '<p>کیک بنفشهٔ دی امضای قنادی ماست؛ سه لایه اسفنج بادام که با شربت گل بنفشه خیس شده و میان آن لایه‌ای از کرم بنفشهٔ دم‌کرده نشسته است. روی کیک با گاناش شکلات سفید پوشانده و با گلبرگ‌های تازهٔ بنفشه تزئین می‌شود.</p><p>بنفشه‌ها را از باغ‌های دامنهٔ البرز در اواخر فروردین می‌چینیم و شربتش را همان هفته می‌گیریم؛ به همین دلیل این کیک تا پایان تابستان با گلبرگ تازه و در باقی سال با بنفشهٔ سایه‌خشک سرو می‌شود.</p>', 'کیک', '2026-11-18', 'این دستور از دفترچهٔ خط‌دار مادربزرگِ بنیان‌گذار آمده است؛ صفحه‌ای که با مداد کنارش نوشته شده: «بنفشه را با صبر بگیر، وگرنه تلخ می‌شود.» سال ۱۳۹۸، در نخستین هفتهٔ افتتاح، همین کیک تنها محصول ویترین بود. امروز هم همان نسبت‌ها را نگه داشته‌ایم؛ فقط پخت را به دمای دقیق‌تر و فرِ همرفتی سپرده‌ایم.', 'آرد بادام\nتخم‌مرغ محلی\nشکر قنادی\nکرهٔ حیوانی\nشربت گل بنفشه\nشکلات سفید بلژیکی\nگلبرگ بنفشهٔ تازه\nنمک دریا', 0, 1, 0, 'عدد', '', '2026-11-18T08:30:00.000Z', '2026-11-18T08:30:00.000Z'),
  ('p-sourdough', 'nan-khamirtorsh-deyrooz', 'نان خمیرترش «دِیروز»', '<p>«دِیروز» نانی است که یک روز کامل صبر می‌کند تا به شما برسد. خمیرترش مادر ما سه سال است زنده نگه داشته می‌شود و هر نان، سی‌وشش ساعت تخمیر آرام را در دمای اتاق و سپس هجده ساعت در یخچال می‌گذراند.</p><p>پوست آن کاراملی و ضخیم است و مغز، مرطوب و کمی اسیدی؛ همان تعادلی که با کرهٔ نمکی و یک فنجان چای، کامل می‌شود.</p>', 'نان', '2026-11-21', 'خمیرترش مادر با آرد و آب و بدون هیچ مخمر صنعتی آغاز شد و از آن زمان هر روز تغذیه می‌شود. سال اول، نان‌ها را در تنور خشتی می‌پختیم؛ امروز تنور برقی با سنگ نسوز جای آن را گرفته، اما زمان‌بندی همان است: شب ورز، صبح پخت.', 'آرد گندم سنگی\nآب چشمه\nخمیرترش مادر (سه‌ساله)\nنمک دریایی\nسبوس گندم', 0, 0, 0, 'عدد', '', '2026-11-21T07:15:00.000Z', '2026-11-21T07:15:00.000Z'),
  ('p-pistachio-cookie', 'cookie-peste-zaferan', 'کوکی پسته و زعفران', '<p>کوکی نرم و کره‌ای با پستهٔ کرمان و زعفران قائنات. خمیر یک شب در یخچال استراحت می‌کند تا عطر زعفران بنشیند و بافت کوکی، تردِ لبه و نرمِ مرکز پیدا کند.</p><p>روی هر کوکی چند تکه پستهٔ کامل گذاشته می‌شود؛ نه پودر، نه رنگ. زعفران هم فقط با گلاب دم می‌شود.</p>', 'کوکی', '2026-11-24', 'این کوکی اولین بار به‌عنوان هدیهٔ نوروزی برای مشتریان قدیمی پخته شد؛ شش عدد در جعبه‌ای کاغذی با ریسمان. بازخوردها آن‌قدر زیاد بود که سال بعد به ویترین برگشت و حالا یکی از سه محصول پرفروش ماست.', 'آرد گندم\nکرهٔ حیوانی\nشکر قهوه‌ای\nپستهٔ کرمان\nزعفران قائنات\nگلاب\nتخم‌مرغ\nنمک دریا', 0, 1, 0, 'عدد', '', '2026-11-24T09:00:00.000Z', '2026-11-24T09:00:00.000Z'),
  ('p-chocolate-cake', 'kik-shokolat-gilas', 'کیک شکلات و گیلاس', '<p>کیک شکلات تلخ با گاناش براق و گیلاس‌های سیاه. این دستور سه تابستان در ویترین بود و حالا در آرشیو نگه داشته می‌شود.</p><p>گیلاس‌ها را در شربت خودشان می‌پختیم و شکلات را با ۷۰ درصد کاکائو انتخاب می‌کردیم تا شیرینی کیک کم و عمیق باشد.</p>', 'کیک', '2025-07-12', 'این کیک سال ۱۴۰۱ برای جشن سالگرد یک مشتری طراحی شد و بعدها به منوی تابستانی اضافه شد. با پایان فصل گیلاس و تغییر منوی پاییز، پختش را متوقف کردیم؛ اما دستور و عکس‌هایش را نگه داشتیم تا روزی که گیلاس دوباره برسد.', 'آرد گندم\nکاکائو ۷۰ درصد\nشکلات تلخ\nکرهٔ حیوانی\nتخم‌مرغ\nشکر قهوه‌ای\nگیلاس سیاه\nخامهٔ صبحانه', 1, 0, 0, 'عدد', '', '2025-07-12T10:00:00.000Z', '2025-07-12T10:00:00.000Z'),
  ('p-croissant', 'croissant-kore-faransavi', 'کروسان کرهٔ فرانسوی', '<p>کروسانی با ۲۷ لایهٔ کرهٔ ایزینی و تخمیر سرد شبانه. ورقه‌کردن خمیر دستی انجام می‌شود و هر مرحله با استراحت در یخچال همراه است تا لایه‌ها پیش از پخت باز شوند.</p><p>پوست آن هنگام برش، صدای خشک و کوتاهی می‌دهد و مغز، تازه و رشته‌ای است. صبح‌ها پیش از ساعت ده از تنور بیرون می‌آید.</p>', 'شیرینی', '2026-11-23', 'ورقه‌کردن کروسان را از یک نانوا در لیون آموختیم که می‌گفت «کره را نباید عجله داد.» سه ماه طول کشید تا ضخامت لایه‌ها در آشپزخانهٔ ما یکنواخت شود. از آن پس، کروسان صبحگاهی بخش ثابتی از ویترین است.', 'آرد نان\nکرهٔ ایزینی ۸۲ درصد\nشیر کامل\nشکر\nمایهٔ خمیر\nنمک دریا', 0, 0, 0, 'عدد', '', '2026-11-23T06:45:00.000Z', '2026-11-23T06:45:00.000Z'),
  ('p-macaron', 'macaron-gol-roz-peste', 'ماکارون گل رز و پسته', '<p>ماکارون‌هایی با پوستهٔ بادام و مغز کرم گل رز و پسته. رنگ صورتی از پودر گل رز گرفته می‌شد، نه رنگ خوراکی.</p><p>این دستور به‌خاطر حساسیت فصل گل رز، تنها چند هفته در سال قابل اجرا بود و اکنون در آرشیو نگهداری می‌شود.</p>', 'شیرینی', '2025-02-09', 'در بهار ۱۴۰۲، گل‌محمدی‌های باغی که برای کرم استفاده می‌کردیم یک‌شبه گران شدند. تصمیم گرفتیم کیفیت را فدای قیمت نکنیم و ماکارون را از ویترین برداریم. این صفحه، یادگاری همان بهار است.', 'آرد بادام\nشکر قنادی\nسفیدهٔ تخم‌مرغ\nکرم گل رز\nکرهٔ حیوانی\nپستهٔ خام\nپودر گل محمدی', 1, 0, 0, 'عدد', '', '2025-02-09T11:30:00.000Z', '2025-02-09T11:30:00.000Z'),
  ('p-lemon-tart', 'tart-limoo-reyhan', 'تارت لیمو و ریحان', '<p>تارتی با خمیر شیرینِ کره و مغز لیموی تازه که با برگ ریحان در دمای پایین دم می‌شود. روی آن مرنگ سوختهٔ لطیف و چند برگ ریحان تازه می‌نشیند.</p><p>ترشی لیمو در این تارت تعمدی است؛ شیرینی مرنگ فقط آن را همراهی می‌کند. بهترین زمان خوردنش، نیم ساعت بعد از بیرون آمدن از یخچال است.</p>', 'شیرینی', '2026-11-20', 'این تارت برای نخستین بار در یک شب‌نشینی خانوادگی سرو شد و همان‌جا تصمیم گرفتیم وارد منو شود. سه نسخه آزمایش شد تا تعادل ترشی و شیرینی درست شود؛ نسخهٔ سوم، همان است که امروز می‌بینید.', 'آرد گندم\nکرهٔ حیوانی\nشکر\nتخم‌مرغ\nلیموی تازه\nپوست لیمو\nریحان\nخامه\nنمک', 0, 1, 0, 'عدد', '', '2026-11-20T12:10:00.000Z', '2026-11-20T12:10:00.000Z'),
  ('p-cardamom-bread', 'nan-shirin-hel-kenjed', 'نان شیرین هل و کنجد', '<p>نان بافته‌شده با هل سبز، کنجد بوداده و کمی عسل. بافت آن بین نان و بریوش است؛ صبح‌ها با چای و عصرها با کره و مربا.</p><p>خمیر را سه بار تا می‌زنیم و بافت را با شیر گرم و کرهٔ نرم نگه می‌داریم. کنجد روی نان، پیش از پخت با کمی شیر چسبانده می‌شود.</p>', 'نان', '2026-11-16', 'هل و کنجد را از یک نانوایی قدیمی در بازار تهران الهام گرفتیم که نانش را با هل می‌پخت. نسخهٔ ما با عسل و کرهٔ بیشتر، نرم‌تر شد و بعد از چند هفته آزمون‌وخطا، جای خودش را در ویترین صبحگاهی پیدا کرد.', 'آرد گندم\nشیر گرم\nکرهٔ حیوانی\nعسل\nهل سبز\nکنجد بوداده\nمایهٔ خمیر\nنمک', 0, 0, 0, 'عدد', '', '2026-11-16T07:50:00.000Z', '2026-11-16T07:50:00.000Z');

-- media — 13 رکورد
INSERT INTO `media` (id, product_id, type, url, sort_order, created_at) VALUES
  ('p-violet-cake-m1', 'p-violet-cake', 'image', '/images/violet-cake.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-violet-cake-m2', 'p-violet-cake', 'image', '/images/atelier.jpg', 1, '2026-12-09T07:46:59.000Z'),
  ('p-sourdough-m1', 'p-sourdough', 'image', '/images/sourdough.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-sourdough-m2', 'p-sourdough', 'image', '/images/atelier.jpg', 1, '2026-12-09T07:46:59.000Z'),
  ('p-pistachio-cookie-m1', 'p-pistachio-cookie', 'image', '/images/pistachio-cookies.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-chocolate-cake-m1', 'p-chocolate-cake', 'image', '/images/chocolate-cake.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-croissant-m1', 'p-croissant', 'image', '/images/croissant.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-croissant-m2', 'p-croissant', 'image', '/images/atelier.jpg', 1, '2026-12-09T07:46:59.000Z'),
  ('p-macaron-m1', 'p-macaron', 'image', '/images/macarons.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-lemon-tart-m1', 'p-lemon-tart', 'image', '/images/lemon-tart.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-lemon-tart-m2', 'p-lemon-tart', 'image', '/images/atelier.jpg', 1, '2026-12-09T07:46:59.000Z'),
  ('p-cardamom-bread-m1', 'p-cardamom-bread', 'image', '/images/cardamom-bread.jpg', 0, '2026-12-09T07:46:59.000Z'),
  ('p-cardamom-bread-m2', 'p-cardamom-bread', 'image', '/images/sourdough.jpg', 1, '2026-12-09T07:46:59.000Z');

-- categories — 4 رکورد
INSERT INTO `categories` (id, name, is_active, sort_order, created_at) VALUES
  ('8d73d460-201c-4547-a623-cccb06978e90', 'شیرینی', 1, 1, '2026-12-09T07:46:59.327Z'),
  ('b93428fb-fe40-4c00-96be-ecdd0b60a988', 'نان', 1, 2, '2026-12-09T07:46:59.327Z'),
  ('29fcac68-3e9d-4100-810c-c16c855ac363', 'کوکی', 1, 3, '2026-12-09T07:46:59.327Z'),
  ('ed7938f3-5109-4c4c-a6bc-f542ebd862f3', 'کیک', 1, 4, '2026-12-09T07:46:59.327Z');

-- settings — 36 رکورد
INSERT INTO `settings` (`key`, value, updated_at) VALUES
  ('admin_password_hash', 'pbkdf2$100000$REPLACE_WITH_A_REAL_HASH$REPLACE_WITH_A_REAL_HASH', '2026-12-09T08:45:16.013Z'),
  ('seasonalTheme', 'none', '2026-12-11T20:06:26.672Z'),
  ('heroSlides', '[{\"url\":\"/images/violet-cake.jpg\",\"title\":\"کیک بنفشهٔ دی\",\"subtitle\":\"اسفنج بادام، کرم بنفشه\"},{\"url\":\"/images/chocolate-cake.jpg\",\"title\":\"جار کیک\",\"subtitle\":\"با طعم های دلخواه\"}]', '2026-12-11T20:06:26.672Z'),
  ('heroEyebrow', 'Est. 1405—  Tonekabon', '2026-12-11T20:06:26.672Z'),
  ('footerNote', 'Baked slowly in Tonekabon', '2026-12-11T20:06:26.672Z'),
  ('partyImage', '/images/party-packs.webp', '2026-12-11T20:06:26.672Z'),
  ('partyTitle', 'پک‌های مجالس و ایونت', '2026-12-11T20:06:26.672Z'),
  ('partyNote', 'سفارش پک‌ها با هماهنگی ۴۸ ساعته و تحویل در مازندران انجام می‌شود.', '2026-12-11T20:06:26.672Z'),
  ('partyIntro', 'برای تولد، دورهمی، مراسم کاری و هر مناسبتی که دوست دارید شیرینی‌اش از آشپزخانهٔ دی بیاید، پک‌های آماده داریم؛ از جعبهٔ هدیهٔ کوچک تا سفارش حجمی برای ایونت. تعداد، بسته‌بندی و کارت اختصاصی را با هم هماهنگ می‌کنیم.', '2026-12-11T20:06:26.672Z'),
  ('partyPacks', '[{\"title\":\"پک دوتایی\",\"detail\":\"یک جار کیک بنفشه، دو کاپ‌کیک و یک کارت دست‌نویس؛ برای هدیه‌های کوچک و تشکر.\",\"photos\":[\"/images/violet-cake.jpg\",\"/images/macarons.jpg\",\"/images/lemon-tart.jpg\"]},{\"title\":\"پک جشن\",\"detail\":\"جعبهٔ هدیه با شش کاپ‌کیک، جار کیک و کارت تبریک؛ مناسب تولد و سالگرد.\",\"photos\":[\"/images/party-packs.webp\",\"/images/chocolate-cake.jpg\",\"/images/macarons.jpg\",\"/images/pistachio-cookies.jpg\"]},{\"title\":\"پک ایونت\",\"detail\":\"سفارش حجمی کیک، ماکارون و کوکی با بسته‌بندی هماهنگ و کارت اختصاصی مراسم.\",\"photos\":[\"/images/party-packs.webp\",\"/images/chocolate-cake.jpg\",\"/images/croissant.jpg\",\"/images/lemon-tart.jpg\"]}]', '2026-12-11T20:06:26.672Z'),
  ('brandName', 'دی بیکری', '2026-12-11T20:06:26.672Z'),
  ('tagline', 'ARCHIVE OF TASTE', '2026-12-11T20:06:26.672Z'),
  ('heroIntro', 'آرشیو زندهٔ دی؛ جایی که هر کیک و نان با تاریخ پخت، مواد اولیه و داستانش نگه داشته می‌شود. بعضی دستورها هنوز هر روز پخته می‌شوند و بعضی، فقط در همین صفحه‌ها زنده می‌مانند.', '2026-12-11T20:06:26.672Z'),
  ('aboutShort', 'آرشیوی آرام از کیک، نان و شیرینی‌های دست‌ساز دی. هر محصول با تاریخ پخت، مواد اولیه و داستانش نگه داشته می‌شود؛ حتی دستورهایی که دیگر پخته نمی‌شوند.', '2026-12-11T20:06:26.672Z'),
  ('atelierStory', 'بیکری دی سال 1405 با یک ویترین کوچک و سه دستور شروع شد. از همان روز اول، هر محصول را در دفتری ثبت کردیم: چه روزی پخته شد، با چه موادی، و چه چیزی در آشپزخانه گذشت.\n\nامروز همین دفتر، ستون فقرات آرشیو ماست. بعضی دستورها فصل دارند و برای همیشه نمی‌مانند؛ آن‌ها را به‌جای فراموش‌کردن، آرشیو می‌کنیم تا روزی دوباره برگردند.', '2026-12-11T20:06:26.672Z'),
  ('email', 'hello@dey2day.com', '2026-12-11T20:06:26.672Z'),
  ('phone', '0912-000-0000', '2026-12-11T20:06:26.672Z'),
  ('address', 'مازندران ، تنکابن', '2026-12-11T20:06:26.672Z'),
  ('hours', 'شنبه تا پنجشنبه، ۹ صبح تا ۸ شب', '2026-12-11T20:06:26.672Z'),
  ('instagram', 'https://instagram.com/dey2day', '2026-12-11T20:06:26.672Z'),
  ('telegram', 'https://t.me/dey2day', '2026-12-11T20:06:26.672Z'),
  ('whatsapp', 'https://wa.me/989120000000', '2026-12-11T20:06:26.672Z'),
  ('bale', 'https://ble.ir/dey2day', '2026-12-11T20:06:26.672Z'),
  ('eitaa', 'https://eitaa.com/dey2day', '2026-12-11T20:06:26.672Z'),
  ('pinterest', '', '2026-12-11T20:06:26.672Z'),
  ('featuredTitle', 'منتخب امروز', '2026-12-11T20:06:26.672Z'),
  ('featuredEyebrow', 'Featured Today', '2026-12-11T20:06:26.672Z'),
  ('featuredDesc', 'سه دستوری که این هفته بیشتر از همه از تنور بیرون آمده‌اند؛ با همان تاریخ پخت و جزئیاتی که در دفتر دی ثبت شده است.', '2026-12-11T20:06:26.672Z'),
  ('atelierImage', '/images/atelier.jpg', '2026-12-11T20:06:26.672Z'),
  ('atelierImageAlt', 'دست‌های آشپز در حال ورز دادن خمیر در آشپزخانهٔ بیکری دی', '2026-12-11T20:06:26.672Z'),
  ('atelierEyebrow', 'The Atelier', '2026-12-11T20:06:26.672Z'),
  ('atelierTitle', 'آشپزخانه‌ای که دستورها را', '2026-12-11T20:06:26.672Z'),
  ('atelierAccent', 'نگه می‌دارد', '2026-12-11T20:06:26.672Z'),
  ('atelierCaption', 'آشپزخانهٔ دی — تنکابن', '2026-12-11T20:06:26.672Z'),
  ('founderName', 'دی', '2026-12-11T20:06:26.672Z'),
  ('founderRole', 'بنیان‌گذار و سرآشپز — «آرام بپز، دقیق ثبت کن.»', '2026-12-11T20:06:26.672Z');

-- customers — 1 رکورد
INSERT INTO `customers` (id, code, name, phone, address, note, created_at, updated_at) VALUES
  ('af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'C-1001', 'مشتری نمونه', '09120000000', 'نشانی نمونه', '', '2026-12-11T08:07:45.613Z', '2026-12-11T08:07:45.613Z');

-- invoices — 5 رکورد
INSERT INTO `invoices` (id, number, customer_id, customer_name, customer_code, customer_phone, issue_date, note, subtotal, discount, tax, total, previous_balance, carry_previous, status, created_at, updated_at) VALUES
  ('c104c98e-b793-45b3-a762-37c997862880', 1, NULL, 'مشتری نمونه', '', '09120000000', '2026-12-10', '', 500000, 0, 0, 500000, 0, 0, 'settled', '2026-12-10T13:01:39.376Z', '2026-12-10T13:01:57.407Z'),
  ('6502326e-1570-4b54-a4cc-7ece46c532d9', 2, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', 'C-1001', '09120000000', '2026-12-11', 'از سفارش شمارهٔ 1 — 10 × نان خمیرترش «دِیروز» — 50 × کوکی پسته و زعفران', 7000000, 0, 0, 7000000, 0, 0, 'settled', '2026-12-11T10:21:40.507Z', '2026-12-11T10:37:50.107Z'),
  ('9b4a8d02-a1c7-4f11-8865-e06d64a7c5ac', 3, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', 'C-1001', '09120000000', '2026-12-11', 'از سفارش شمارهٔ 2 — 50 × کروسان کرهٔ فرانسوی', 7500000, 0, 0, 7500000, 0, 0, 'settled', '2026-12-11T10:43:28.036Z', '2026-12-11T14:57:45.068Z'),
  ('78a7eafc-2562-4936-a900-08065507f7f9', 4, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', 'C-1001', '09120000000', '2026-12-11', 'از سفارش شمارهٔ 3 — 10 × تارت لیمو و ریحان — 20 × نان شیرین هل و کنجد', 5500000, 0, 0, 5500000, 0, 0, 'debt', '2026-12-11T15:02:15.284Z', '2026-12-11T15:04:05.742Z'),
  ('e73a7042-5b97-4d8c-a7fd-8bdfe6b0a6d8', 5, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', 'C-1001', '09120000000', '2026-12-11', 'از سفارش شمارهٔ 4 — 25 × نان خمیرترش «دِیروز»', 4500000, 0, 450000, 4950000, 2000000, 1, 'issued', '2026-12-11T15:39:30.733Z', '2026-12-11T15:39:30.733Z');

-- invoice_items — 7 رکورد
INSERT INTO `invoice_items` (id, invoice_id, product_id, title, unit, quantity, unit_price, discount, line_total, sort_order) VALUES
  ('60000538-1bbe-440d-9ad4-18d7b70b1ba9', 'c104c98e-b793-45b3-a762-37c997862880', 'p-croissant', 'کروسان کرهٔ فرانسوی', 'عدد', 1, 500000, 0, 500000, 0),
  ('33d6bd98-2625-4dd6-8ef1-db0e79f5cda7', '6502326e-1570-4b54-a4cc-7ece46c532d9', 'p-sourdough', 'نان خمیرترش «دِیروز»', 'عدد', 10, 200000, 0, 2000000, 0),
  ('25e3a6e3-ece3-4ffc-b293-30f0dd9b934a', '6502326e-1570-4b54-a4cc-7ece46c532d9', 'p-pistachio-cookie', 'کوکی پسته و زعفران', 'عدد', 50, 100000, 0, 5000000, 1),
  ('ebf05165-29c8-40b3-b251-81d9737d6e61', '9b4a8d02-a1c7-4f11-8865-e06d64a7c5ac', 'p-croissant', 'کروسان کرهٔ فرانسوی', 'عدد', 50, 150000, 0, 7500000, 0),
  ('aaebb868-5674-4b00-90c8-2b418dea5f69', '78a7eafc-2562-4936-a900-08065507f7f9', 'p-lemon-tart', 'تارت لیمو و ریحان', 'عدد', 10, 250000, 0, 2500000, 0),
  ('a951f92f-35eb-4d26-8665-8bcdba717319', '78a7eafc-2562-4936-a900-08065507f7f9', 'p-cardamom-bread', 'نان شیرین هل و کنجد', 'عدد', 20, 150000, 0, 3000000, 1),
  ('d8885b05-0f10-4acf-a51a-3225073557ab', 'e73a7042-5b97-4d8c-a7fd-8bdfe6b0a6d8', 'p-sourdough', 'نان خمیرترش «دِیروز»', 'عدد', 25, 180000, 0, 4500000, 0);

-- payments — 7 رکورد
INSERT INTO `payments` (id, direction, amount, method, cheque_number, cheque_bank, cheque_owner, cheque_national_id, cheque_date, transfer_card, transfer_tracking, paid_at, invoice_id, customer_id, title, note, created_at) VALUES
  ('3458fab9-976c-4356-b1b1-98a5566f240d', 'in', 500000, 'cash', '', '', '', '', '', '', '', '2026-12-10', 'c104c98e-b793-45b3-a762-37c997862880', NULL, 'پرداخت فاکتور 1', '', '2026-12-10T13:01:57.101Z'),
  ('d2cb52b8-7051-49a3-a9fb-c5156f7be36f', 'in', 1000000, 'cash', '', '', '', '', '', '', '', '2026-12-11', '6502326e-1570-4b54-a4cc-7ece46c532d9', 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'پرداخت اولیه فاکتور 2', '', '2026-12-11T10:21:40.540Z'),
  ('333b0ebb-546b-44f9-bd23-21c149806104', 'in', 6000000, 'cash', '', '', '', '', '', '', '', '2026-12-11', '6502326e-1570-4b54-a4cc-7ece46c532d9', 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'پرداخت فاکتور 2', '', '2026-12-11T10:37:50.078Z'),
  ('34a38c1b-a1b4-4f9c-82dc-e5c217ab84cc', 'in', 3000000, 'cheque', '3333333333333333', 'ملی', 'مشتری نمونه', '0012345678', '', '', '', '2027-01-10', '9b4a8d02-a1c7-4f11-8865-e06d64a7c5ac', 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'پرداخت فاکتور 3', '', '2026-12-11T14:03:36.570Z'),
  ('6c4f1c29-c222-4542-a4e4-e0403171a27f', 'in', 4500000, 'cash', '', '', '', '', '', '', '', '2026-12-11', '9b4a8d02-a1c7-4f11-8865-e06d64a7c5ac', 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'پرداخت فاکتور 3', '', '2026-12-11T14:57:45.028Z'),
  ('1ded67fe-6c8f-4d1e-9938-7d86d9ca3529', 'in', 1000000, 'transfer', '', '', '', '', '', '', '', '2026-12-11', '78a7eafc-2562-4936-a900-08065507f7f9', 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'پرداخت اولیه فاکتور 4', '', '2026-12-11T15:02:15.326Z'),
  ('8d115793-c09e-43ef-ad75-5b4c69f8e8d2', 'in', 2500000, 'cheque', '4444444444444444', 'ملی', 'مشتری نمونه', '0012345678', '', '', '', '2026-12-11', '78a7eafc-2562-4936-a900-08065507f7f9', 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'پرداخت فاکتور 4', '', '2026-12-11T15:04:05.707Z');

-- payment_allocations: بدون رکورد

-- expenses: بدون رکورد

-- expense_categories — 8 رکورد
INSERT INTO `expense_categories` (id, name, sort_order) VALUES
  ('60f9bee4-0c97-4d77-9e84-a7570672d148', 'مواد اولیه', 1),
  ('40945a4c-8320-4646-8281-3f33acda2c3f', 'بسته‌بندی', 2),
  ('a5d68fdf-1a74-4f00-8ae3-210f790ff885', 'حمل و ارسال', 3),
  ('0f30d45b-307a-4abf-8ab3-b3bc97364690', 'حقوق', 4),
  ('c268fd2a-91f9-43c8-8461-d1f199e93d34', 'اجاره', 5),
  ('94d92245-a06b-431c-8f9d-69276af7924c', 'قبوض', 6),
  ('eae89724-617f-43fa-accd-2e6c2e9f072f', 'تبلیغات', 7),
  ('9f55092a-6b30-4e56-b683-50892a507dd1', 'سایر', 8);

-- orders — 4 رکورد
INSERT INTO `orders` (id, number, customer_id, customer_name, customer_phone, recipient_name, recipient_phone, category, title, flavor, weight_grams, layers, cake_text, items, delivery_date, delivery_time, order_date, agreed_price, discount, with_tax, deposit, deposit_method, carry_previous, status, note, invoice_id, created_at, updated_at) VALUES
  ('030ec25d-c4de-4003-b59a-5a0f2ea1bc63', 1, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', '09120000000', 'مشتری نمونه', '09120000000', 'نان، کوکی', 'نان خمیرترش «دِیروز»، کوکی پسته و زعفران', '', 0, 0, '', '[{\"productId\":\"p-sourdough\",\"category\":\"نان\",\"title\":\"نان خمیرترش «دِیروز»\",\"quantity\":10,\"layers\":0,\"flavor\":\"\",\"weightGrams\":0,\"unitPrice\":200000},{\"productId\":\"p-pistachio-cookie\",\"category\":\"کوکی\",\"title\":\"کوکی پسته و زعفران\",\"quantity\":50,\"layers\":0,\"flavor\":\"\",\"weightGrams\":0,\"unitPrice\":100000}]', '2026-12-12', '09:30', '2026-12-11', 7000000, 0, 0, 1000000, 'cash', 0, 'registered', 'باکس', '6502326e-1570-4b54-a4cc-7ece46c532d9', '2026-12-11T10:21:11.676Z', '2026-12-11T15:08:41.130Z'),
  ('23b5e9e1-adc6-4bc8-b587-6ad118f741b7', 2, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', '09120000000', 'مشتری نمونه', '09120000000', 'شیرینی', 'کروسان کرهٔ فرانسوی', '', 0, 0, '', '[{\"productId\":\"p-croissant\",\"category\":\"شیرینی\",\"title\":\"کروسان کرهٔ فرانسوی\",\"quantity\":50,\"layers\":0,\"flavor\":\"\",\"weightGrams\":0,\"unitPrice\":150000}]', '2026-12-12', '09:00', '2026-12-11', 7500000, 0, 0, 0, 'cash', 0, 'delivered', 'تحویل به موقع', '9b4a8d02-a1c7-4f11-8865-e06d64a7c5ac', '2026-12-11T10:43:14.567Z', '2026-12-11T15:01:42.659Z'),
  ('0195f27e-e51a-4b8a-80cb-51c081ec3b10', 3, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', '09120000000', 'مشتری نمونه', '09120000000', 'شیرینی، نان', 'تارت لیمو و ریحان، نان شیرین هل و کنجد', '', 0, 0, '', '[{\"productId\":\"p-lemon-tart\",\"category\":\"شیرینی\",\"title\":\"تارت لیمو و ریحان\",\"quantity\":10,\"layers\":0,\"flavor\":\"\",\"weightGrams\":0,\"unitPrice\":250000},{\"productId\":\"p-cardamom-bread\",\"category\":\"نان\",\"title\":\"نان شیرین هل و کنجد\",\"quantity\":20,\"layers\":0,\"flavor\":\"\",\"weightGrams\":0,\"unitPrice\":150000}]', '2026-12-13', '10:00', '2026-12-11', 5500000, 0, 0, 1000000, 'transfer', 1, 'confirmed', 'باکس مخصوص', '78a7eafc-2562-4936-a900-08065507f7f9', '2026-12-11T15:01:59.171Z', '2026-12-11T15:02:15.412Z'),
  ('27466222-e3f6-4448-884a-48125289e95c', 4, 'af9c6b9d-04f8-4a0d-9adf-c8050d12ae05', 'مشتری نمونه', '09120000000', 'مشتری نمونه', '09120000000', 'نان', 'نان خمیرترش «دِیروز»', '', 0, 0, '', '[{\"productId\":\"p-sourdough\",\"category\":\"نان\",\"title\":\"نان خمیرترش «دِیروز»\",\"quantity\":25,\"layers\":0,\"flavor\":\"\",\"weightGrams\":0,\"unitPrice\":180000}]', '2026-12-13', '10:30', '2026-12-11', 4500000, 0, 1, 0, 'cash', 1, 'confirmed', 'باکس', 'e73a7042-5b97-4d8c-a7fd-8bdfe6b0a6d8', '2026-12-11T15:39:10.749Z', '2026-12-11T15:39:30.778Z');

SET FOREIGN_KEY_CHECKS = 1;

-- نمای‌های گزارشی (فقط خواندن)

CREATE OR REPLACE VIEW v_invoice_balances AS
SELECT i.id,
       i.number,
       i.issue_date,
       i.customer_id,
       i.customer_name,
       i.customer_code,
       i.status,
       i.subtotal,
       i.discount,
       i.tax,
       i.total,
       i.previous_balance,
       COALESCE((SELECT SUM(p.amount) FROM payments p
                  WHERE p.invoice_id = i.id AND p.direction = 'in'), 0)
         + COALESCE((SELECT SUM(a.amount) FROM payment_allocations a
                      WHERE a.invoice_id = i.id), 0) AS paid,
       i.total - (
         COALESCE((SELECT SUM(p.amount) FROM payments p
                    WHERE p.invoice_id = i.id AND p.direction = 'in'), 0)
         + COALESCE((SELECT SUM(a.amount) FROM payment_allocations a
                      WHERE a.invoice_id = i.id), 0)
       ) AS balance
  FROM invoices i
 WHERE i.status <> 'canceled';

CREATE OR REPLACE VIEW v_customer_summary AS
SELECT c.id,
       c.code,
       c.name,
       c.phone,
       COUNT(i.id)                       AS invoice_count,
       COALESCE(SUM(i.total), 0)         AS total_billed,
       MAX(i.issue_date)                 AS last_invoice_date,
       COALESCE((SELECT SUM(p.amount) FROM payments p
                  WHERE p.customer_id = c.id AND p.direction = 'in'), 0)
         + COALESCE((SELECT SUM(a.amount)
                       FROM payment_allocations a
                       JOIN invoices i2 ON i2.id = a.invoice_id
                      WHERE i2.customer_id = c.id), 0) AS total_paid
  FROM customers c
  LEFT JOIN invoices i ON i.customer_id = c.id AND i.status <> 'canceled'
 GROUP BY c.id, c.code, c.name, c.phone;

CREATE OR REPLACE VIEW v_product_sales AS
SELECT p.id,
       p.title,
       p.category,
       COUNT(ii.id)                        AS line_count,
       COALESCE(SUM(ii.quantity), 0)       AS sold_quantity,
       COALESCE(SUM(ii.line_total), 0)     AS revenue
  FROM products p
  LEFT JOIN invoice_items ii ON ii.product_id = p.id
  GROUP BY p.id, p.title, p.category;

CREATE OR REPLACE VIEW v_monthly_revenue AS
SELECT SUBSTR(i.issue_date, 1, 7)            AS month,
       COUNT(*)                             AS invoice_count,
       COALESCE(SUM(i.total), 0)            AS billed,
       COALESCE(SUM(b.paid), 0)             AS paid
  FROM invoices i
  LEFT JOIN v_invoice_balances b ON b.id = i.id
 WHERE i.status <> 'canceled'
 GROUP BY SUBSTR(i.issue_date, 1, 7);
