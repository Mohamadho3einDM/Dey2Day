import { redirect } from "next/navigation";
import { getSession, hasPermission, type Session } from "./auth";
import type { Permission } from "./permissions";

/** Page guard: sends a visitor without access away instead of showing data. */
export async function requirePage(permission?: Permission): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (permission && !hasPermission(session, permission)) redirect("/admin/no-access");
  return session;
}

/** Only the owner may manage panel users. */
export async function requireOwnerPage(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "owner") redirect("/admin/no-access");
  return session;
}
