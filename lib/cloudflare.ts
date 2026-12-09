import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

/**
 * Runtime bindings available to the app on Cloudflare.
 * DB is the D1 database. Images live on ImageKit, so no R2 bucket is needed.
 */
export interface AppEnv {
  DB: D1Database;
  /** Bucket that serves old /media uploads on this host; new files use ImageKit. */
  FILES?: R2Bucket;
  ADMIN_PASSWORD?: string;
  AUTH_SECRET?: string;
  IMAGEKIT_PRIVATE_KEY?: string;
  IMAGEKIT_FOLDER?: string;
  IMAGEKIT_UPLOAD_URL?: string;
}

export async function getEnv(): Promise<AppEnv> {
  const { env } = await getCloudflareContext({ async: true });
  const bindings = env as unknown as Partial<AppEnv>;

  if (!bindings.DB) {
    throw new Error("اتصال دیتابیس (DB) در دسترس نیست.");
  }

  return {
    DB: bindings.DB,
    FILES: bindings.FILES,
    ADMIN_PASSWORD: bindings.ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD,
    AUTH_SECRET: bindings.AUTH_SECRET ?? process.env.AUTH_SECRET,
    IMAGEKIT_PRIVATE_KEY:
      bindings.IMAGEKIT_PRIVATE_KEY ?? process.env.IMAGEKIT_PRIVATE_KEY,
    IMAGEKIT_FOLDER: bindings.IMAGEKIT_FOLDER ?? process.env.IMAGEKIT_FOLDER,
    IMAGEKIT_UPLOAD_URL:
      bindings.IMAGEKIT_UPLOAD_URL ?? process.env.IMAGEKIT_UPLOAD_URL,
  };
}
