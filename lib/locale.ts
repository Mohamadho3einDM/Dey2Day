import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, isLocale, resolveLocale, type Locale } from "./i18n";

/**
 * Reads the language of the requested URL. proxy.ts derives it from the
 * `/en` or `/ar` prefix and passes it in the `x-locale` header. The old
 * cookie remains only as a fallback for requests that bypass proxy.ts.
 * Server components only.
 */
export async function getLocale(): Promise<Locale> {
  const headerLocale = (await headers()).get("x-locale");
  if (isLocale(headerLocale)) return headerLocale;
  const store = await cookies();
  return resolveLocale(store.get(LOCALE_COOKIE)?.value);
}
