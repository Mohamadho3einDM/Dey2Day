import { Reveal } from "@/components/reveal";
import { type Locale } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/site-settings";
import { parseTestimonials } from "@/lib/site-settings";

interface TestimonialsProps {
  locale: Locale;
  settings: SiteSettings;
}

export function Testimonials({ locale, settings }: TestimonialsProps) {
  const items = parseTestimonials(settings.testimonials);
  if (items.length === 0) return null;

  const eyebrow = settings.testimonialsEyebrow;
  const title = settings.testimonialsTitle;
  const desc = settings.testimonialsDesc;

  return (
    <section className="wrap py-14 md:py-20">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && (
              <h2 className="mt-4 text-[1.8rem] leading-tight text-plum-deep md:text-[2.2rem]">
                {title}
              </h2>
            )}
            {desc && (
              <p className="mt-3 max-w-lg text-sm leading-8 text-ink-soft">{desc}</p>
            )}
          </div>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <Reveal key={`${item.name}-${index}`} delay={index * 80}>
            <article className="flex h-full flex-col rounded-[28px] border border-plum/10 bg-white/70 p-6 shadow-[0_20px_45px_-38px_rgba(74,18,70,0.45)]">
              <div className="flex items-center gap-1 text-amber-500" aria-label={`${item.rating} از ۵`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <svg
                    key={i}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill={i < item.rating ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                ))}
              </div>

              <p className="mt-4 flex-1 text-sm leading-8 text-ink">
                <span className="font-display text-2xl text-plum/40" aria-hidden="true">
                  “
                </span>
                {item.text}
                <span className="font-display text-2xl text-plum/40" aria-hidden="true">
                  ”
                </span>
              </p>

              <div className="mt-5 flex items-center gap-3 border-t border-plum/8 pt-4">
                {item.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.avatar}
                    alt={item.name}
                    className="h-11 w-11 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-lilac-soft font-display text-lg text-plum">
                    {(item.name || "؟").charAt(0)}
                  </span>
                )}
                <div>
                  <p className="text-sm font-semibold text-plum-deep">{item.name}</p>
                  {item.role && (
                    <p className="text-xs text-ink-soft">{item.role}</p>
                  )}
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}