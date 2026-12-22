import { t, type Locale, localePath } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/site-settings";
import { parseContacts, parseEmails, parseFaqItems, parseTestimonials } from "@/lib/site-settings";
import { absoluteUrl, SITE_URL } from "@/lib/site-url";
import type { JournalPost } from "@/lib/journal";
import type { Product } from "@/lib/types";

/**
 * Google's structured-data blocks (schema.org). Each block is an inline
 * JSON script; `<` is escaped so user copy cannot close the script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

function toLatinDigits(value: string): string {
  return value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
}

function phoneHref(phone: string): string {
  const digits = toLatinDigits(phone).replace(/[^\d+]/g, "");
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;
  if (digits.startsWith("0")) return `+98${digits.slice(1)}`;
  return digits;
}

const SOCIAL_KEYS = [
  "instagram",
  "telegram",
  "rubika",
  "bale",
  "eitaa",
  "pinterest",
] as const;

export function bakeryJsonLd(settings: SiteSettings, description: string) {
  const contacts = parseContacts(settings.contacts);
  const socials = SOCIAL_KEYS.map((key) => settings[key].trim()).filter(Boolean);
  const phones = contacts.map((contact) => contact.phone).filter(Boolean);
  const emails = parseEmails(settings.emails);
  const testimonials = parseTestimonials(settings.testimonials);
  const reviewCount = testimonials.length;
  const averageRating =
    reviewCount > 0
      ? Math.round((testimonials.reduce((sum, item) => sum + item.rating, 0) / reviewCount) * 10) / 10
      : 0;

  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "Bakery"],
    "@id": `${SITE_URL}/#bakery`,
    name: settings.brandName,
    alternateName: "Dey2day",
    url: SITE_URL,
    logo: absoluteUrl("/brand/dey-logo-512.webp"),
    image: absoluteUrl("/brand/dey-logo-512.webp"),
    description,
    ...(phones.length > 0
      ? { telephone: phoneHref(phones[0]) }
      : settings.phone
        ? { telephone: phoneHref(settings.phone) }
        : {}),
    ...(emails.length > 0 ? { email: emails[0] } : {}),
    ...(contacts.length > 0
      ? {
          contactPoint: contacts.map((contact) => ({
            "@type": "ContactPoint",
            telephone: phoneHref(contact.phone),
            contactType: "customer service",
            availableLanguage: ["fa", "en", "ar"],
            ...(contact.whatsapp ? { url: contact.whatsapp } : {}),
          })),
        }
      : settings.phone
        ? {
            contactPoint: {
              "@type": "ContactPoint",
              telephone: phoneHref(settings.phone),
              contactType: "customer service",
              availableLanguage: ["fa", "en", "ar"],
            },
          }
        : {}),
    ...(settings.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: settings.address.replace(/\s*\n\s*/g, "، "),
            addressLocality: "تهران",
            addressCountry: "IR",
          },
        }
      : {}),
    ...(settings.hours ? { openingHours: settings.hours } : {}),
    ...(socials.length > 0 ? { sameAs: socials } : {}),
    ...(reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: averageRating,
            reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
          review: testimonials.map((item) => ({
            "@type": "Review",
            author: { "@type": "Person", name: item.name },
            reviewRating: {
              "@type": "Rating",
              ratingValue: item.rating,
              bestRating: 5,
              worstRating: 1,
            },
            reviewBody: item.text,
          })),
        }
      : {}),
  };
}

export function websiteJsonLd(name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name,
    alternateName: "Dey2day",
    url: SITE_URL,
    description,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/catalog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function faqJsonLd(settings: SiteSettings) {
  const items = parseFaqItems(settings.faqItems).filter(
    (item) => item.q.trim() && item.a.trim(),
  );
  if (items.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q.trim(),
      acceptedAnswer: { "@type": "Answer", text: item.a.trim() },
    })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Home / catalog / cookito crumb labels, shared by the pages. */
export function breadcrumbLabels(locale: Locale) {
  return {
    home: t(locale, "breadcrumb.home"),
    archive: t(locale, "breadcrumb.archive"),
    cookito: t(locale, "nav.cookito"),
  };
}

export function articleJsonLd(post: JournalPost, locale: Locale, path: string) {
  const coverUrl = post.cover.startsWith("http")
    ? post.cover
    : absoluteUrl(post.cover);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title[locale],
    description: post.excerpt[locale],
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    image: [coverUrl],
    author: { "@type": "Organization", name: "Dey2day", url: SITE_URL },
    publisher: {
      "@type": "Organization",
      name: "Dey2day",
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/brand/dey-logo-512.webp"),
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": absoluteUrl(localePath(locale, path)),
    },
    inLanguage: locale === "fa" ? "fa" : locale === "ar" ? "ar" : "en",
  };
}

export function itemListJsonLd(
  products: Product[],
  locale: Locale,
  path: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    url: absoluteUrl(localePath(locale, path)),
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(localePath(locale, `/products/${product.slug}`)),
      name: product.title,
      image:
        product.media?.[0]?.url
          ? product.media[0].url.startsWith("http")
            ? product.media[0].url
            : absoluteUrl(product.media[0].url)
          : undefined,
    })),
  };
}

export function journalItemListJsonLd(
  posts: JournalPost[],
  locale: Locale,
  path: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    url: absoluteUrl(localePath(locale, path)),
    numberOfItems: posts.length,
    itemListElement: posts.map((post, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(localePath(locale, `/journal/${post.slug}`)),
      name: post.title[locale],
      image: post.cover.startsWith("http") ? post.cover : absoluteUrl(post.cover),
    })),
  };
}
