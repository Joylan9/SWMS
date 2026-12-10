import dotenv from 'dotenv';
dotenv.config();

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends transactional email through Brevo's HTTPS API (free plan, no SMTP port needed).
 * Set BREVO_API_KEY and MAIL_FROM_EMAIL (a sender verified in Brevo). Without them, sending
 * is skipped so local development and tests never need a mail account.
 */
export function emailEnabled(): boolean {
  return Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL);
}

export async function sendEmail(msg: EmailMessage): Promise<boolean> {
  if (!emailEnabled()) return false;
  try {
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
  } catch (err) {
    console.error('Email send failed:', (err as Error).message);
    return false;
  }
}
