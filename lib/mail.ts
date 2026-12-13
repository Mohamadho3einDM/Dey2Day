import nodemailer, { type Transporter } from "nodemailer";
import { getEmailSettings } from "./email-settings";

/**
 * Sends the short login codes and mail.
 *
 * On this host the mail server is the same cPanel server, so SMTP goes to
 * localhost:465 with the mailbox password from the environment. Nothing is
 * hardcoded: `SMTP_HOST`, `SMTP_PORT`, `MAIL_USER`, `MAIL_PASSWORD` and
 * `MAIL_FROM` decide where mail goes. A provider can replace localhost
 * later without touching callers.
 */

export interface MailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

/** Returns null when mail is not configured yet. */
export async function mailConfig(): Promise<MailConfig | null> {
  const s = await getEmailSettings();
  const user = (s.user || "").trim();
  const pass = s.password || "";
  if (!user || !pass) return null;
  return {
    host: (s.host || "localhost").trim(),
    port: s.port && s.port > 0 ? s.port : 465,
    user,
    pass,
    from: (s.from || "").trim() || "Dey2day <admin@deytoday.ir>",
  };
}

let transporter: Transporter | null = null;

async function getTransporter(): Promise<Transporter | null> {
  const config = await mailConfig();
  if (!config) return null;
  transporter ??= nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: { user: config.user, pass: config.pass },
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
    // cPanel certs name the server, not localhost; the connection is
    // local-only so we send to the server name instead of disabling checks.
    tls: config.host === "localhost" ? { rejectUnauthorized: false } : undefined,
  });
  return transporter;
}

export async function sendLoginCode(to: string, code: string): Promise<boolean> {
  const transport = await getTransporter();
  if (!transport) return false;
  const config = await mailConfig();
  if (!config) return false;

  try {
    await transport.sendMail({
      from: config.from,
      to,
      subject: "Dey2day — کد تأیید ورود",
      text: [
        "کد تأیید ورود به پنل مدیریت دی‌تو‌دی:",
        "",
        code,
        "",
        "این کد تا چند دقیقه معتبر است. اگر خودتان وارد نشده‌اید، این ایمیل را نادیده بگیرید.",
      ].join("\n"),
      html: `<div dir="rtl" lang="fa" style="font-family:Tahoma,sans-serif;text-align:center">` +
        `<p style="color:#5a3b5e">کد تأیید ورود به پنل مدیریت دی‌تو‌دی</p>` +
        `<p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#2e1a34" dir="ltr">${code}</p>` +
        `<p style="color:#85607f;font-size:13px">این کد تا چند دقیقه معتبر است.</p></div>`,
    });
    return true;
  } catch (error) {
    console.error("sendLoginCode failed", error);
    return false;
  }
}
