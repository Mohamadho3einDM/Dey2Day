import { CookitoManager } from "@/components/admin/cookito-manager";
import { requireCookitoPage } from "@/lib/admin-access";
import { listCookieEntries } from "@/lib/cookito";

export const dynamic = "force-dynamic";

export default async function CookitoPage() {
  await requireCookitoPage();
  const entries = await listCookieEntries(1000);
  return <CookitoManager initial={entries} />;
}
