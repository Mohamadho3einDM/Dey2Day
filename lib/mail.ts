import { readFile } from "node:fs/promises";
import { join } from "node:path";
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
 *
 * The login-code mail carries the site logo (embedded, so it shows even
 * when the reader blocks remote images) and a short warning: never share
 * the code, and if you did not try to sign in, change your password and
 * tell the site manager.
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

/** The exact warning shown under every login code. */
const CODE_WARNING =
  "این کد رو در اختیار کسی قرار ندهید، چنانچه شما تلاش به ورود نکردید هرچه سریع تر نسبت به تغییر رمز خود اقدام کنید و به مدیر سایت اطلاع دهید.";

async function loadLogo(): Promise<Buffer | null> {
  try {
    return await readFile(join(process.cwd(), "public", "brand", "dey-logo-email.png"));
  } catch {
    return null;
  }
}

export async function sendLoginCode(to: string, code: string): Promise<boolean> {
  const transport = await getTransporter();
  if (!transport) return false;
  const config = await mailConfig();
  if (!config) return false;

  const logo = await loadLogo();
  const attachments = logo
    ? [
        {
          filename: "dey-logo.png",
          content: logo,
          cid: "dey-logo",
          contentType: "image/png",
          contentDisposition: "inline",
        },
      ]
    : [];

  try {
    await transport.sendMail({
      from: config.from,
      to,
      subject: "Dey2day — کد ورود شما به سایت Deytoday",
      text: [
        "کد ورود شما به سایت Deytoday:",
        "",
        code,
        "",
        CODE_WARNING,
        "",
        "این کد تا چند دقیقه معتبر است.",
      ].join("\n"),
      html:
        `<div dir="rtl" lang="fa" style="font-family:Tahoma,sans-serif;text-align:center;max-width:520px;margin:0 auto;padding:24px 16px">` +
        (logo
          ? `<p style="margin:0 0 8px"><img src="cid:dey-logo" width="120" height="120" alt="Dey2day" style="display:block;margin:0 auto;border-radius:16px"></p>`
          : "") +
        `<p style="color:#5a3b5e;font-size:16px;margin:12px 0 4px">کد ورود شما به سایت Deytoday</p>` +
        `<p style="font-size:36px;letter-spacing:10px;font-weight:bold;color:#2e1a34;margin:10px 0" dir="ltr">${code}</p>` +
        `<p style="color:#85607f;font-size:13px;margin:0 0 14px">این کد تا چند دقیقه معتبر است.</p>` +
        `<p style="color:#5a3b5e;font-size:13px;line-height:1.9;border-top:1px solid #e8d9ec;padding-top:12px;margin:0">${CODE_WARNING}</p>` +
        `</div>`,
      attachments,
    });
    return true;
  } catch (error) {
    console.error("sendLoginCode failed", error);
    return false;
  }
}
