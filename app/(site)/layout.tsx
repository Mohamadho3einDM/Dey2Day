import { ContactCta } from "@/components/contact-cta";
import { FeedbackWidget } from "@/components/feedback-widget";
import { SeasonalDecor } from "@/components/seasonal-decor";
import { SeasonalFall } from "@/components/seasonal-fall";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { bakeryJsonLd, JsonLd } from "@/components/structured-data";
import { listCategoryNames } from "@/lib/categories";
import { localizeSettings } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { resolveSeasonalTheme } from "@/lib/seasonal-theme";
import { getSettings } from "@/lib/settings";
import { parseContacts, parseFaqItems } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const settings = localizeSettings(await getSettings(), locale);
  const categories = await listCategoryNames(true);
  const season = resolveSeasonalTheme(settings.seasonalTheme);

  return (
    <div data-season={season} className="flex min-h-dvh flex-col">
      <JsonLd data={bakeryJsonLd(settings, settings.aboutShort)} />
      <SeasonalDecor theme={season} />
      <SeasonalFall theme={season} />
      <SiteHeader brandName={settings.brandName} locale={locale} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} categories={categories} locale={locale} />
      <ContactCta locale={locale} contacts={parseContacts(settings.contacts)} />
      <FeedbackWidget locale={locale} faqItems={parseFaqItems(settings.faqItems)} />
    </div>
  );
}
