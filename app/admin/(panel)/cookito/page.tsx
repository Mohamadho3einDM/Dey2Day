import { CookitoManager } from "@/components/admin/cookito-manager";
import { requireCookitoPage } from "@/lib/admin-access";
import { listCookieDraws, listCookieEntries } from "@/lib/cookito";

export const dynamic = "force-dynamic";

export default async function CookitoPage() {
  await requireCookitoPage();
  const [entries, draws] = await Promise.all([
    listCookieEntries(1000),
    listCookieDraws(20),
  ]);
  return <CookitoManager initial={entries} initialDraws={draws} />;
}
