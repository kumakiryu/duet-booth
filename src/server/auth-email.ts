/**
 * Branded duet-booth transactional auth email helpers.
 *
 * Keeps all email provider credentials strictly server-side, never includes
 * personal/developer email addresses or raw Firebase project IDs in templates,
 * and rewrites Firebase reset links to duet-booth's own `/auth/action` page.
 */

import nodemailer from 'nodemailer';

export const BRAND_NAME = 'duet-booth';
export const RESET_ACTION_PATH = '/auth/action';

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_SMTP_HOST_RE = /^[a-z0-9.-]+$/i;

export type EmailProvider = 'smtp' | 'brevo' | 'resend' | 'none';

export interface SmtpTransportConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}

export interface EmailSenderConfig {
  configured: boolean;
  provider: EmailProvider;
  apiKey: string;
  from: string;
  replyTo?: string;
  smtp?: SmtpTransportConfig;
}

export interface RenderedAuthEmail {
  subject: string;
  html: string;
  text: string;
}

export interface SmtpMailMessage {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export interface SmtpTransportLike {
  sendMail: (mail: SmtpMailMessage) => Promise<unknown>;
  close?: () => void;
}

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254 || /[\r\n]/.test(trimmed)) return false;
  return SIMPLE_EMAIL_RE.test(trimmed);
}

/**
 * Formats an email sender header so the display name always appears as `duet-booth`
 * unless the caller explicitly provided a formatted `"Name <addr@domain>"` value.
 */
export function formatBrandedFromHeader(rawFrom: string, brandName = BRAND_NAME): string {
  const trimmed = stripHeaderNewlines(rawFrom);
  if (!trimmed) return '';
  if (trimmed.includes('<') && trimmed.includes('>')) {
    return trimmed;
  }
  return `${brandName} <${trimmed}>`;
}

/**
 * Extracts display name and email address from either `"Name <addr@domain>"` or `"addr@domain"`.
 */
export function parseSenderAddress(
  rawFrom: string,
  defaultName = BRAND_NAME
): { name: string; email: string } {
  const cleaned = stripHeaderNewlines(rawFrom);
  const angleMatch = cleaned.match(/^(.*?)\s*<([^<>]+)>$/);
  if (angleMatch) {
    const name = angleMatch[1].trim().replace(/^["']|["']$/g, '') || defaultName;
    const email = angleMatch[2].trim();
    return { name, email };
  }
  return { name: defaultName, email: cleaned };
}

function isResendSandboxAddress(rawFrom: string): boolean {
  const { email } = parseSenderAddress(rawFrom);
  return email.toLowerCase().endsWith('@resend.dev');
}

function isGmailAddress(email: string): boolean {
  const lower = email.trim().toLowerCase();
  return lower.endsWith('@gmail.com') || lower.endsWith('@googlemail.com');
}

function resolveSmtpSenderConfig(
  env: Record<string, string | undefined>,
  replyTo?: string
): EmailSenderConfig | null {
  const user = stripHeaderNewlines(env.SMTP_USER ?? '');
  const rawPass = (env.SMTP_PASS ?? '').trim();
  if (!user || !rawPass) return null;

  const explicitHost = stripHeaderNewlines(env.SMTP_HOST ?? '');
  const gmailInferred = !explicitHost && isGmailAddress(user);
  const host = explicitHost || (gmailInferred ? 'smtp.gmail.com' : '');
  if (!host || !SAFE_SMTP_HOST_RE.test(host)) return null;

  const isGmailHost = host.toLowerCase() === 'smtp.gmail.com' || gmailInferred;
  // Google displays 16-char App Passwords with spaces ("abcd efgh ijkl mnop"); strip whitespace automatically.
  const pass = isGmailHost ? rawPass.replace(/\s+/g, '') : rawPass;
  if (!pass) return null;

  const rawPort = (env.SMTP_PORT ?? '').trim();
  const parsedPort = rawPort ? Number.parseInt(rawPort, 10) : Number.NaN;
  const rawSecure = (env.SMTP_SECURE ?? '').trim().toLowerCase();

  let port: number;
  if (Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535) {
    port = parsedPort;
  } else if (rawSecure === 'true' || isGmailHost) {
    port = 465;
  } else {
    port = 587;
  }

  const secure =
    rawSecure === 'true' ? true : rawSecure === 'false' ? false : port === 465;

  const rawFrom = stripHeaderNewlines(env.SMTP_FROM ?? env.EMAIL_FROM ?? '');
  const parsedFrom = rawFrom ? parseSenderAddress(rawFrom) : null;
  const useRawFrom =
    Boolean(parsedFrom && isValidEmailAddress(parsedFrom.email)) &&
    !isResendSandboxAddress(rawFrom);

  let from = '';
  if (useRawFrom) {
    from = formatBrandedFromHeader(rawFrom);
  } else if (isValidEmailAddress(user)) {
    from = formatBrandedFromHeader(user);
  } else {
    return null;
  }

  return {
    configured: true,
    provider: 'smtp',
    apiKey: '',
    from,
    ...(replyTo ? { replyTo } : {}),
    smtp: { host, port, secure, user, pass },
  };
}

function resolveBrevoSenderConfig(
  env: Record<string, string | undefined>,
  replyTo?: string
): EmailSenderConfig | null {
  const apiKey = (env.BREVO_API_KEY ?? '').trim();
  if (!apiKey) return null;

  const rawFrom = stripHeaderNewlines(env.BREVO_FROM ?? env.EMAIL_FROM ?? '');
  if (!rawFrom || isResendSandboxAddress(rawFrom)) return null;

  const parsed = parseSenderAddress(rawFrom);
  if (!isValidEmailAddress(parsed.email)) return null;

  return {
    configured: true,
    provider: 'brevo',
    apiKey,
    from: formatBrandedFromHeader(rawFrom),
    ...(replyTo ? { replyTo } : {}),
  };
}

function resolveResendSenderConfig(
  env: Record<string, string | undefined>,
  replyTo?: string
): EmailSenderConfig | null {
  const apiKey = (env.RESEND_API_KEY ?? '').trim();
  const rawFrom = stripHeaderNewlines(env.EMAIL_FROM ?? '');
  if (!apiKey || !rawFrom) return null;

  return {
    configured: true,
    provider: 'resend',
    apiKey,
    from: formatBrandedFromHeader(rawFrom),
    ...(replyTo ? { replyTo } : {}),
  };
}

export function resolveEmailSenderConfig(
  env: Record<string, string | undefined> = process.env
): EmailSenderConfig {
  const rawReplyTo = stripHeaderNewlines(env.EMAIL_REPLY_TO ?? '');
  const replyTo = rawReplyTo && isValidEmailAddress(rawReplyTo) ? rawReplyTo : undefined;
  const preferredProvider = (env.EMAIL_PROVIDER ?? '').trim().toLowerCase();

  const unconfigured: EmailSenderConfig = {
    configured: false,
    provider: 'none',
    apiKey: '',
    from: '',
  };

  if (preferredProvider === 'smtp') {
    return resolveSmtpSenderConfig(env, replyTo) ?? unconfigured;
  }
  if (preferredProvider === 'brevo') {
    return resolveBrevoSenderConfig(env, replyTo) ?? unconfigured;
  }
  if (preferredProvider === 'resend') {
    return resolveResendSenderConfig(env, replyTo) ?? unconfigured;
  }

  return (
    resolveSmtpSenderConfig(env, replyTo) ??
    resolveBrevoSenderConfig(env, replyTo) ??
    resolveResendSenderConfig(env, replyTo) ??
    unconfigured
  );
}

/**
 * Resolves a safe application origin for password-reset links without trusting
 * spoofed Host/Origin headers. Prefers configured `APP_URL` or allowlisted origins.
 */
export function resolveSafeAppOrigin(options: {
  requestOrigin?: string;
  hostHeader?: string;
  protocol?: string;
  env?: Record<string, string | undefined>;
}): string | null {
  const env = options.env ?? process.env;
  const allowlisted: string[] = [];

  const pushOrigin = (raw: string | undefined) => {
    if (!raw) return;
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          allowlisted.push(parsed.origin);
        }
      } catch {
        // Ignore placeholders like MY_APP_URL
      }
    }
  };

  pushOrigin(env.APP_URL);
  pushOrigin(env.CORS_ALLOWED_ORIGINS);
  pushOrigin(env.WS_ALLOWED_ORIGINS);

  const normalizedRequestOrigin = (() => {
    const raw = (options.requestOrigin ?? '').trim();
    if (!raw) return null;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      return null;
    }
    return null;
  })();

  if (normalizedRequestOrigin) {
    const match = allowlisted.find(
      (origin) => origin.toLowerCase() === normalizedRequestOrigin.toLowerCase()
    );
    if (match) return match;
  }

  if (allowlisted.length > 0) {
    return allowlisted[0];
  }

  // Local / preview fallback when APP_URL is unset
  const host = (options.hostHeader ?? '').trim();
  if (host && /^[a-z0-9.-]+(:\d{1,5})?$/i.test(host)) {
    const proto = options.protocol === 'https' ? 'https' : 'http';
    return `${proto}://${host}`;
  }

  return normalizedRequestOrigin;
}

/**
 * Rewrites a Firebase Admin-generated password reset link so the user opens
 * duet-booth's own `/auth/action` page instead of Firebase's default hosted domain.
 */
export function buildBrandedResetActionUrl(firebaseResetLink: string, appOrigin: string): string {
  let originUrl: URL;
  try {
    originUrl = new URL(appOrigin);
  } catch {
    throw new Error('Invalid application origin for password reset link.');
  }
  if (originUrl.protocol !== 'http:' && originUrl.protocol !== 'https:') {
    throw new Error('Application origin must use http or https.');
  }

  let parsedFirebaseLink: URL;
  try {
    parsedFirebaseLink = new URL(firebaseResetLink);
  } catch {
    throw new Error('Invalid password reset link generated by auth provider.');
  }

  const oobCode = parsedFirebaseLink.searchParams.get('oobCode')?.trim();
  if (!oobCode) {
    throw new Error('Password reset link did not include an action code.');
  }

  const branded = new URL(RESET_ACTION_PATH, originUrl.origin);
  branded.searchParams.set('mode', 'resetPassword');
  branded.searchParams.set('oobCode', oobCode);

  const lang = parsedFirebaseLink.searchParams.get('lang')?.trim();
  if (lang && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(lang)) {
    branded.searchParams.set('lang', lang);
  }

  return branded.toString();
}

/**
 * Renders the branded duet-booth password reset email (HTML + plain text).
 * Deliberately omits both the recipient's email address and any operator email
 * from the visible message body so no email address is exposed in previews or screenshots.
 */
export function buildPasswordResetEmail(options: {
  actionUrl: string;
  brandName?: string;
}): RenderedAuthEmail {
  const brand = options.brandName?.trim() || BRAND_NAME;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(options.actionUrl);
  } catch {
    throw new Error('Password reset email requires a valid action URL.');
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('Password reset action URL must use http or https.');
  }

  const safeUrl = parsedUrl.toString();
  const escapedUrl = escapeHtml(safeUrl);
  const escapedBrand = escapeHtml(brand);

  const subject = `Reset your ${brand} password`;

  const text = [
    `${brand}`,
    '',
    'We received a request to reset your password.',
    'Open the link below to choose a new password for your account:',
    '',
    safeUrl,
    '',
    'This link expires automatically for your security.',
    "If you didn't request a password reset, you can safely ignore this email — your password will stay unchanged.",
    '',
    `— ${brand}`,
  ].join('\n');

  const preheader = `Use this secure one-time link to choose a new ${escapedBrand} password.`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F5F2ED;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141312;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F5F2ED;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E5DFD7;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(20,19,18,0.06);">
            <tr>
              <td style="background-color:#141312;padding:24px 32px;border-bottom:3px solid #E11D48;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="width:42px;vertical-align:middle;">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="width:36px;height:36px;border-radius:10px;background-color:#23211F;border:1px solid #35322F;">
                        <tr>
                          <td align="center" valign="middle" style="padding:5px;">
                            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                              <tr>
                                <td style="width:9px;height:14px;border-radius:3px;background-color:#FFFFFF;">&nbsp;</td>
                                <td style="width:4px;">&nbsp;</td>
                                <td style="width:9px;height:14px;border-radius:3px;background-color:#E11D48;">&nbsp;</td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td style="padding-left:12px;vertical-align:middle;">
                      <div style="font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#FAF8F5;line-height:1.15;">${escapedBrand}</div>
                      <div style="font-size:11px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;text-transform:uppercase;letter-spacing:0.1em;color:#A8A19A;margin-top:3px;">Shared Photobooth Studio</div>
                    </td>
                    <td align="right" style="vertical-align:middle;">
                      <span style="display:inline-block;padding:4px 9px;border-radius:6px;background-color:#23211F;border:1px solid #35322F;font-size:10px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;text-transform:uppercase;letter-spacing:0.08em;color:#E7E2DC;">Security</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 32px 28px 32px;">
                <p style="margin:0 0 8px 0;font-size:11px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;text-transform:uppercase;letter-spacing:0.1em;color:#E11D48;font-weight:600;">
                  Password Recovery
                </p>
                <h1 style="margin:0 0 14px 0;font-size:24px;font-weight:700;letter-spacing:-0.025em;color:#141312;line-height:1.2;">
                  Reset your password
                </h1>
                <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#45413D;">
                  We received a request to reset the password for your <strong style="color:#141312;">${escapedBrand}</strong> account. Click the button below to choose a fresh password and get back into the studio.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 26px 0;">
                  <tr>
                    <td style="border-radius:12px;background-color:#E11D48;">
                      <a href="${escapedUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;letter-spacing:-0.01em;color:#FFFFFF;text-decoration:none;border-radius:12px;">
                        Reset Password
                      </a>
                    </td>
                  </tr>
                </table>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px 0;background-color:#FAF8F5;border:1px solid #ECE7E1;border-radius:12px;">
                  <tr>
                    <td style="padding:14px 16px;font-size:13px;line-height:1.55;color:#57524C;">
                      <strong style="color:#141312;">One-time link:</strong> This link expires automatically for your protection. If you didn&rsquo;t request a password reset, you can safely ignore this message &mdash; your password won&rsquo;t change.
                    </td>
                  </tr>
                </table>
                <div style="padding:14px 16px;background-color:#FFFFFF;border:1px dashed #DDD6CE;border-radius:12px;">
                  <div style="font-size:11px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;text-transform:uppercase;letter-spacing:0.06em;color:#6E6862;margin-bottom:6px;">
                    Button not working? Paste this link into your browser
                  </div>
                  <div style="font-size:12px;line-height:1.45;word-break:break-all;color:#45413D;">
                    <a href="${escapedUrl}" target="_blank" rel="noopener noreferrer" style="color:#E11D48;text-decoration:underline;">${escapedUrl}</a>
                  </div>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background-color:#FAF8F5;border-top:1px solid #ECE7E1;font-size:12px;color:#78716A;line-height:1.5;">
                Sent by <strong style="color:#141312;">${escapedBrand}</strong> &middot; Automated account security notice. Please do not forward this link.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

export async function sendBrandedPasswordResetEmail(options: {
  toEmail: string;
  actionUrl: string;
  config: EmailSenderConfig;
  fetchImpl?: typeof fetch;
  smtpTransportImpl?: SmtpTransportLike;
}): Promise<void> {
  if (!options.config.configured || options.config.provider === 'none') {
    throw new Error('Branded transactional email sender is not configured.');
  }

  const safeToEmail = stripHeaderNewlines(options.toEmail);
  if (!isValidEmailAddress(safeToEmail)) {
    throw new Error('Invalid recipient email address.');
  }

  const rendered = buildPasswordResetEmail({ actionUrl: options.actionUrl });

  if (options.config.provider === 'smtp') {
    const smtp = options.config.smtp;
    if (!smtp) {
      throw new Error('SMTP transport configuration is missing.');
    }

    const ownedTransport = !options.smtpTransportImpl;
    const transport: SmtpTransportLike =
      options.smtpTransportImpl ??
      nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: {
          user: smtp.user,
          pass: smtp.pass,
        },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });

    try {
      await transport.sendMail({
        from: stripHeaderNewlines(options.config.from),
        to: safeToEmail,
        subject: stripHeaderNewlines(rendered.subject),
        html: rendered.html,
        text: rendered.text,
        ...(options.config.replyTo ? { replyTo: stripHeaderNewlines(options.config.replyTo) } : {}),
      });
      return;
    } catch (error) {
      const code =
        typeof (error as { code?: unknown } | null)?.code === 'string'
          ? (error as { code: string }).code
          : '';
      const responseCode =
        typeof (error as { responseCode?: unknown } | null)?.responseCode === 'number'
          ? String((error as { responseCode: number }).responseCode)
          : '';
      const detail = [code, responseCode].filter(Boolean).join(' / ') || 'transport_error';
      throw new Error(`SMTP email delivery failed (${detail}).`);
    } finally {
      if (ownedTransport) {
        transport.close?.();
      }
    }
  }

  const fetchFn = options.fetchImpl ?? fetch;

  if (options.config.provider === 'brevo') {
    const sender = parseSenderAddress(options.config.from);
    const payload: Record<string, unknown> = {
      sender: {
        name: sender.name,
        email: sender.email,
      },
      to: [{ email: safeToEmail }],
      subject: rendered.subject,
      htmlContent: rendered.html,
      textContent: rendered.text,
    };
    if (options.config.replyTo) {
      payload.replyTo = { email: stripHeaderNewlines(options.config.replyTo) };
    }

    const response = await fetchFn('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': options.config.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(
        `Brevo email delivery failed (${response.status}): ${errorText.slice(0, 200)}`
      );
    }
    return;
  }

  if (options.config.provider === 'resend') {
    const payload: Record<string, unknown> = {
      from: stripHeaderNewlines(options.config.from),
      to: [safeToEmail],
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    };
    if (options.config.replyTo) {
      payload.reply_to = stripHeaderNewlines(options.config.replyTo);
    }

    const response = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(
        `Transactional email delivery failed (${response.status}): ${errorText.slice(0, 200)}`
      );
    }
    return;
  }

  throw new Error('Branded transactional email sender is not configured.');
}
