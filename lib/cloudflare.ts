import { MySqlDatabase } from "./mysql";
import type { MySqlDatabase as Database } from "./mysql";

/**
 * Runtime settings for the app when it runs on a normal Node host.
 *
 * The database is MySQL; the few secrets come from the environment file that
 * the hosting panel keeps outside the web root.
 */
export interface AppEnv {
  DB: Database;
  ADMIN_PASSWORD?: string;
  AUTH_SECRET?: string;
  /** Folder that receives uploaded images. */
  UPLOAD_DIR?: string;
}

let database: MySqlDatabase | null = null;

export async function getEnv(): Promise<AppEnv> {
  database ??= new MySqlDatabase();

  return {
    DB: database,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    AUTH_SECRET: process.env.AUTH_SECRET,
    UPLOAD_DIR: process.env.UPLOAD_DIR,
  };
}
