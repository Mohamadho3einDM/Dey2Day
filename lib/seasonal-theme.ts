/**
 * Seasonal looks for the store front.
 *
 * The selected id is stored as a plain setting, so the admin form, the shared
 * settings layer and the site layout can all use the same definitions without
 * touching the database.
 */

export const SEASONAL_THEMES = [
  "none",
  "spring",
  "summer",
  "autumn",
  "winter",
  "halloween",
  "yalda",
  "christmas",
  "nowruz",
] as const;

export type SeasonalTheme = (typeof SEASONAL_THEMES)[number];

export interface SeasonalThemeOption {
  id: SeasonalTheme;
  /** Name shown in the admin picker. */
  label: string;
  /** One line about what the theme adds. */
  hint: string;
  /** Three swatches used by the picker preview. */
  swatch: [string, string, string];
}

export const SEASONAL_THEME_OPTIONS: SeasonalThemeOption[] = [
  {
    id: "none",
    label: "تم همیشگی",
    hint: "پوستهٔ بنفش همیشگی سایت، بدون المان مناسبتی.",
    swatch: ["#800080", "#c084fc", "#fbf8f4"],
  },
  {
    id: "spring",
    label: "بهار",
    hint: "شکوفهٔ صورتی، سبزهٔ تازه و لاله‌های بهاری.",
    swatch: ["#d1477a", "#6aa84f", "#fbf8f3"],
  },
  {
    id: "summer",
    label: "تابستان",
    hint: "نارنجی آفتاب، آسمان آبی و برش لیمو.",
    swatch: ["#e06a2c", "#1f8fb8", "#fdf9f2"],
  },
  {
    id: "autumn",
    label: "پاییز",
    hint: "نارنجی برگ افرا، عسل و بلوط پاییزی.",
    swatch: ["#b4551e", "#d9a02a", "#fbf6ec"],
  },
  {
    id: "winter",
    label: "زمستان",
    hint: "آبی یخی، دانهٔ برف و قندیل‌های شفاف.",
    swatch: ["#2b6fa8", "#8fc3e0", "#f5f9fc"],
  },
  {
    id: "halloween",
    label: "هالویین",
    hint: "کدو تنبل نارنجی، شب بنفش و آب‌نبات.",
    swatch: ["#d2691e", "#7b3fa0", "#f8f3e9"],
  },
  {
    id: "yalda",
    label: "شب یلدا",
    hint: "انار و دانه‌های یاقوتی، طلای هندوانه و آسمان شب.",
    swatch: ["#a01235", "#1b0a24", "#d9a13e"],
  },
  {
    id: "christmas",
    label: "کریسمس",
    hint: "سبز کاج، سرخی توت و توپ‌های براق کریسمس.",
    swatch: ["#157347", "#c81e37", "#e8c766"],
  },
  {
    id: "nowruz",
    label: "نوروز",
    hint: "فیروزهٔ سفرهٔ هفت‌سین، طلا و سبزهٔ نوروزی.",
    swatch: ["#0f7b74", "#c99a12", "#6b9e3f"],
  },
];

/** Turns any stored value into a known theme id; unknown values fall back to none. */
export function resolveSeasonalTheme(value: unknown): SeasonalTheme {
  return typeof value === "string" && (SEASONAL_THEMES as readonly string[]).includes(value)
    ? (value as SeasonalTheme)
    : "none";
}
