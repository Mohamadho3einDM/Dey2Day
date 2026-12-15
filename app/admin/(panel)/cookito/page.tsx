import { CookitoManager } from "@/components/admin/cookito-manager";
import { requireCookitoPage } from "@/lib/admin-access";
import { getCookitoConfig, listCookieDraws, listCookieEntries } from "@/lib/cookito";

export const dynamic = "force-dynamic";

export default async function CookitoPage() {
  await requireCookitoPage();
  const [entries, draws, config] = await Promise.all([
    listCookieEntries(1000),
    listCookieDraws(20),
    getCookitoConfig(),
  ]);
  return <CookitoManager initial={entries} initialDraws={draws} initialConfig={config} />;
}
