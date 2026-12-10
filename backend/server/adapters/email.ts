import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
dotenv.config();

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends transactional email. Two options, Brevo wins when both are set:
 *  - Brevo HTTPS API: BREVO_API_KEY + MAIL_FROM_EMAIL (works on hosts that block SMTP ports).
 *  - Gmail SMTP: GMAIL_USER + GMAIL_APP_PASSWORD (a Google "app password", not the account password).
 * With neither, sending is skipped so local development and tests never need a mail account.
 */
const brevoEnabled = () => Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL);
const gmailEnabled = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

export function emailEnabled(): boolean {
  return brevoEnabled() || gmailEnabled();
}

async function sendWithBrevo(msg: EmailMessage): Promise<boolean> {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY!, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: process.env.MAIL_FROM_NAME || 'SWMS', email: process.env.MAIL_FROM_EMAIL },
      to: [{ email: msg.to }],
      subject: msg.subject,
      textContent: msg.text,
    }),
  });
  if (!res.ok) console.error(`Email send failed: HTTP ${res.status}`);
  return res.ok;
}

async function sendWithGmail(msg: EmailMessage): Promise<boolean> {
  const user = process.env.GMAIL_USER!;
  // Short timeouts: some hosts silently block SMTP ports, and the sign-in screen must not hang.
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s+/g, '') },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  await transport.sendMail({
    from: `"${process.env.MAIL_FROM_NAME || 'SWMS'}" <${user}>`,
    to: msg.to,
    subject: msg.subject,
    text: msg.text,
  });
  return true;
}

export async function sendEmail(msg: EmailMessage): Promise<boolean> {
  if (!emailEnabled()) return false;
  try {
    return brevoEnabled() ? await sendWithBrevo(msg) : await sendWithGmail(msg);
  } catch (err) {
    console.error('Email send failed:', (err as Error).message);
    return false;
  }
}
