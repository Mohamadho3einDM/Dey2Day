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
  /** Mailbox for sending login codes (see lib/mail.ts). */
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  MAIL_USER?: string;
  MAIL_PASSWORD?: string;
  MAIL_FROM?: string;
  /** Owner mailbox for the panel-password login (no user row). */
  OWNER_EMAIL?: string;
}

let database: MySqlDatabase | null = null;

export async function getEnv(): Promise<AppEnv> {
  database ??= new MySqlDatabase();

  return {
    DB: database,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    AUTH_SECRET: process.env.AUTH_SECRET,
    UPLOAD_DIR: process.env.UPLOAD_DIR,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    MAIL_USER: process.env.MAIL_USER,
    MAIL_PASSWORD: process.env.MAIL_PASSWORD,
    MAIL_FROM: process.env.MAIL_FROM,
    OWNER_EMAIL: process.env.OWNER_EMAIL,
  };
}
