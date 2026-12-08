import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

/**
 * Runtime bindings available to the app on Cloudflare.
 * DB is the D1 database, FILES is the R2 bucket holding uploaded media.
 */
export interface AppEnv {
  DB: D1Database;
  FILES: R2Bucket;
  ADMIN_PASSWORD?: string;
  AUTH_SECRET?: string;
}

export async function getEnv(): Promise<AppEnv> {
  const { env } = await getCloudflareContext({ async: true });
  const bindings = env as unknown as Partial<AppEnv>;

  if (!bindings.DB) {
    throw new Error("اتصال دیتابیس (DB) در دسترس نیست.");
  }

  return {
    DB: bindings.DB,
    FILES: bindings.FILES as R2Bucket,
    ADMIN_PASSWORD: bindings.ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD,
    AUTH_SECRET: bindings.AUTH_SECRET ?? process.env.AUTH_SECRET,
  };
}
