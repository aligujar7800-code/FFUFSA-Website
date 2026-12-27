import dotenv from 'dotenv';
import { escapeHtml } from '../utils/security.js';

dotenv.config();

function getResendConfig() {
  return {
    apiKey: process.env.RESEND_API_KEY,
    fromEmail: process.env.RESEND_FROM_EMAIL || 'FFUFSA <noreply@aitoolssystem.com>',
    defaultAppUrl: process.env.APP_URL || 'https://ffufsa.com',
  };
}

function sanitizeSafeUrl(rawUrl, fallback = 'https://ffufsa.com') {
  try {
    const parsed = new URL(String(rawUrl || fallback));
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().replace(/\/+$/, '');
    }
  } catch {}
  return fallback;
}

export async function sendResendEmail({ to, subject, html, text }) {
  const { apiKey, fromEmail } = getResendConfig();
  if (!apiKey) {
    console.error('[RESEND ERROR] RESEND_API_KEY is not configured in .env');
    return { success: false, error: 'Resend API key missing' };
  }

  const recipients = Array.isArray(to) ? to : [to];

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: recipients,
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(15000),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      console.error('[RESEND DISPATCH ERROR]', res.status, data);
      return { success: false, error: data?.message || 'Failed to dispatch email via Resend' };
    }

    console.log(`[RESEND SENT] Delivered email to ${recipients.join(', ')} (ID: ${data.id})`);
    return { success: true, id: data.id };
  } catch (err) {
    console.error('[RESEND NETWORK ERROR]', err.message);
    return { success: false, error: err.message };
  }
}

function buildBrandHeader(cleanAppUrl, subtitle) {
  const safeAppUrl = escapeHtml(cleanAppUrl);
  const safeSubtitle = escapeHtml(subtitle);
  return `
    <tr>
      <td style="padding: 32px 32px 20px; text-align: left; border-bottom: 1px solid #1f222a;">
        <table border="0" cellpadding="0" cellspacing="0">
          <tr>
            <td valign="middle" style="width: 44px;">
              <img src="${safeAppUrl}/images/logo.png" alt="FFUFSA" width="44" height="44" style="width: 44px; height: 44px; border-radius: 10px; display: block; border: 1px solid #262626;" />
            </td>
            <td valign="middle" style="padding-left: 12px;">
              <div style="font-size: 16px; font-weight: 700; letter-spacing: 0.04em; color: #ffffff; line-height: 1.2;">
                FFUFSA
              </div>
              <div style="font-size: 11px; font-family: monospace; color: #71717a; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 2px;">
                ${safeSubtitle}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `;
}

function wrapEmailLayout(headerHtml, bodyHtml) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; background-color: #040508; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #040508; padding: 40px 16px;">
        <tr>
          <td align="center">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 560px; background: #0c0e14; border: 1px solid #1f222a; border-radius: 18px; overflow: hidden;">
              ${headerHtml}
              <tr>
                <td style="padding: 28px 32px 32px;">
                  ${bodyHtml}
                  <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #1f222a; font-size: 11px; color: #71717a; text-align: center;">
                    © ${new Date().getFullYear()} FFUFSA · Business Systems &amp; Cloud Platforms · ffufsa.com
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

export async function sendVerificationEmail({ to, fullName, token, appUrl }) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const verifyLink = `${cleanAppUrl}/verify-email?token=${encodeURIComponent(token)}`;
  const safeVerifyLink = escapeHtml(verifyLink);
  const subject = 'Verify your email address · FFUFSA';
  const name = fullName || 'Customer';
  const safeName = escapeHtml(name);

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Account Verification'),
    `
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Verify your email address</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 24px;">
        Hi <strong>${safeName}</strong>,<br>
        Thank you for creating an FFUFSA account. Verify your email address to activate your account and manage your cloud business systems.
      </p>
      <div style="margin: 26px 0; text-align: center;">
        <a href="${safeVerifyLink}" target="_blank" style="display: inline-block; background: #ffffff; color: #040508; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 30px; border-radius: 999px;">
          Verify Email Address →
        </a>
      </div>
      <p style="font-size: 12px; color: #71717a; line-height: 1.6; margin: 20px 0 0;">
        Or paste this URL into your browser:<br>
        <a href="${safeVerifyLink}" target="_blank" style="color: #93c5fd; word-break: break-all;">${safeVerifyLink}</a>
      </p>
      <p style="font-size: 11px; color: #52525b; margin: 16px 0 0;">This verification link expires in 24 hours.</p>
    `
  );

  const text = `Hi ${name},\n\nVerify your email on FFUFSA:\n${verifyLink}\n\nThis link expires in 24 hours.\nFFUFSA`;
  return sendResendEmail({ to, subject, html, text });
}

export async function sendWeeklyVerificationCodeEmail({ to, fullName, code, appUrl }) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const safeCode = escapeHtml(code);
  const subject = `Your Security Verification Code: ${code} · FFUFSA`;
  const name = fullName || 'Customer';
  const safeName = escapeHtml(name);

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Security & Authentication'),
    `
      <div style="color: #93c5fd; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 12px;">
        Weekly Security Verification
      </div>
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Your 6-digit login code</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 22px;">
        Hi <strong>${safeName}</strong>,<br>
        To protect your cloud databases and business data, we require email verification every 7 days.
      </p>
      <div style="background: #141720; border: 1px solid #262a36; border-radius: 14px; padding: 20px; text-align: center; margin-bottom: 20px;">
        <div style="font-size: 11px; font-family: monospace; color: #71717a; text-transform: uppercase; letter-spacing: 0.14em; margin-bottom: 8px;">One-Time Code</div>
        <div style="font-size: 34px; font-weight: 800; letter-spacing: 0.25em; color: #ffffff; font-family: monospace;">${safeCode}</div>
      </div>
      <p style="font-size: 12px; color: #a1a1aa; margin: 0;">This code expires in <strong>15 minutes</strong>.</p>
    `
  );

  const text = `Hi ${name},\n\nYour FFUFSA 6-digit verification code is: ${code}\nExpires in 15 minutes.`;
  return sendResendEmail({ to, subject, html, text });
}

export async function sendPasswordResetEmail({ to, fullName, resetToken, appUrl }) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const resetLink = `${cleanAppUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
  const safeResetLink = escapeHtml(resetLink);
  const subject = 'Reset Your Password · FFUFSA';
  const name = fullName || 'Customer';
  const safeName = escapeHtml(name);

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Password Recovery'),
    `
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Reset your password</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 22px;">
        Hi <strong>${safeName}</strong>,<br>
        Click below to set a new password for your FFUFSA account.
      </p>
      <div style="margin: 26px 0; text-align: center;">
        <a href="${safeResetLink}" target="_blank" style="display: inline-block; background: #ffffff; color: #040508; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 30px; border-radius: 999px;">
          Reset Password →
        </a>
      </div>
      <p style="font-size: 12px; color: #71717a; word-break: break-all;">${safeResetLink}</p>
      <p style="font-size: 11px; color: #52525b; margin: 16px 0 0;">This link is valid for 1 hour.</p>
    `
  );

  const text = `Hi ${name},\n\nReset your FFUFSA password:\n${resetLink}\n\nValid for 1 hour.`;
  return sendResendEmail({ to, subject, html, text });
}

export async function sendPaymentReceiptEmail({
  to,
  fullName,
  orderNumber,
  amount,
  currency = 'USD',
  planName = 'Cloud Workspace',
  billingCycle = 'monthly',
  endDate,
  launchUrl = 'https://ffufsa.com/dashboard',
  provider = 'Kelviq',
  appUrl,
}) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const safeLaunchUrl = escapeHtml(sanitizeSafeUrl(launchUrl, `${cleanAppUrl}/dashboard`));
  const subject = `Payment Confirmed · ${planName} Active · Order #${orderNumber}`;
  const name = fullName || 'Customer';
  const formattedEndDate = endDate
    ? new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : 'Active';

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Payment Receipt'),
    `
      <div style="color: #4ade80; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 10px;">✓ Paid &amp; Active</div>
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Your workspace is live</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 20px;">
        Hi <strong>${escapeHtml(name)}</strong>,<br>
        Your payment for <strong>${escapeHtml(planName)} (${escapeHtml(billingCycle)})</strong> has been confirmed via ${escapeHtml(provider)}.
      </p>
      <div style="background: #141720; border: 1px solid #262a36; border-radius: 12px; padding: 18px; margin-bottom: 22px;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size: 13px; line-height: 1.8;">
          <tr><td style="color: #71717a;">Order:</td><td align="right" style="color: #ffffff; font-family: monospace;">${escapeHtml(orderNumber)}</td></tr>
          <tr><td style="color: #71717a;">Plan:</td><td align="right" style="color: #ffffff;">${escapeHtml(planName)}</td></tr>
          <tr><td style="color: #71717a;">Amount:</td><td align="right" style="color: #4ade80; font-weight: 700;">${escapeHtml(currency)} ${escapeHtml(Number(amount || 0).toLocaleString())}</td></tr>
          <tr><td style="color: #71717a;">Renewal Date:</td><td align="right" style="color: #ffffff;">${escapeHtml(formattedEndDate)}</td></tr>
        </table>
      </div>
      <div style="text-align: center;">
        <a href="${safeLaunchUrl}" target="_blank" style="display: inline-block; background: #ffffff; color: #040508; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 30px; border-radius: 999px;">
          Open Workspace →
        </a>
      </div>
    `
  );

  const text = `Hi ${name},\n\nPayment confirmed for ${planName} (${currency} ${amount}). Order: ${orderNumber}.\nOpen workspace: ${launchUrl}`;
  return sendResendEmail({ to, subject, html, text });
}

export async function sendSubscriptionWarningEmail({ to, fullName, daysLeft, endDate, appUrl }) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const safeDays = escapeHtml(daysLeft);
  const subject = `Action Required: FFUFSA subscription expires in ${daysLeft} day${daysLeft > 1 ? 's' : ''}`;
  const name = fullName || 'Customer';
  const formattedDate = endDate ? new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'soon';

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Subscription Reminder'),
    `
      <div style="color: #f59e0b; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 10px;">${safeDays} Day(s) Remaining</div>
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Subscription expires on ${escapeHtml(formattedDate)}</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 22px;">
        Hi <strong>${escapeHtml(name)}</strong>,<br>
        Your FFUFSA cloud workspace subscription is scheduled to expire on <strong>${escapeHtml(formattedDate)}</strong>. Renew or manage billing from your dashboard to avoid interruption.
      </p>
      <div style="text-align: center;">
        <a href="${escapeHtml(cleanAppUrl)}/dashboard" style="display: inline-block; background: #ffffff; color: #040508; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 30px; border-radius: 999px;">
          Open Dashboard →
        </a>
      </div>
    `
  );

  const text = `Hi ${name},\n\nYour FFUFSA subscription expires on ${formattedDate} (${daysLeft} day(s) remaining).\nManage billing at ${cleanAppUrl}/dashboard`;
  return sendResendEmail({ to, subject, html, text });
}

export async function sendSubscriptionExpiredEmail({ to, fullName, appUrl }) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const subject = 'FFUFSA Cloud Subscription Expired';
  const name = fullName || 'Customer';

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Subscription Notice'),
    `
      <div style="color: #ef4444; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 10px;">Subscription Expired</div>
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Your cloud workspace has paused</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 22px;">
        Hi <strong>${escapeHtml(name)}</strong>,<br>
        Your subscription has expired. All of your business data remains safely preserved — renew anytime from your FFUFSA dashboard to restore live cloud access.
      </p>
      <div style="text-align: center;">
        <a href="${escapeHtml(cleanAppUrl)}/dashboard" style="display: inline-block; background: #ffffff; color: #040508; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 30px; border-radius: 999px;">
          Renew Subscription →
        </a>
      </div>
    `
  );

  const text = `Hi ${name},\n\nYour FFUFSA cloud subscription has expired. Your data is safe. Renew at ${cleanAppUrl}/dashboard`;
  return sendResendEmail({ to, subject, html, text });
}

export async function sendSubscriptionCancellationCodeEmail({ to, fullName, code, appUrl }) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const subject = `Your StoreDude Cancellation Code: ${code} · FFUFSA`;
  const name = fullName || 'Store Owner';

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Cancellation Verification'),
    `
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Confirm Cloud Cancellation</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 20px;">
        Hi <strong>${escapeHtml(name)}</strong>,<br>
        Enter this 6-digit code in your StoreDude Desktop app to confirm cloud cancellation and download your offline backup:
      </p>
      <div style="background: #141720; border: 1px solid #3f1d24; border-radius: 14px; padding: 20px; text-align: center; margin-bottom: 20px;">
        <div style="font-size: 36px; font-weight: 800; letter-spacing: 0.25em; color: #ffffff; font-family: monospace;">${escapeHtml(code)}</div>
      </div>
      <p style="font-size: 12px; color: #71717a;">Expires in 10 minutes.</p>
    `
  );

  const text = `Hi ${name},\n\nYour StoreDude cancellation code is: ${code}\nExpires in 10 minutes.`;
  return sendResendEmail({ to, subject, html, text });
}

export async function sendSubscriptionCancelledNoticeEmail({ to, fullName, appUrl }) {
  const { defaultAppUrl } = getResendConfig();
  const cleanAppUrl = sanitizeSafeUrl(appUrl || defaultAppUrl, defaultAppUrl);
  const subject = 'StoreDude Cloud Subscription Canceled · FFUFSA';
  const name = fullName || 'Store Owner';

  const html = wrapEmailLayout(
    buildBrandHeader(cleanAppUrl, 'Cancellation Confirmed'),
    `
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 14px; color: #ffffff;">Subscription Canceled</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin: 0 0 20px;">
        Hi <strong>${escapeHtml(name)}</strong>,<br>
        Your StoreDude Cloud subscription has been canceled and your data was synced to your local desktop POS. Your cloud copy is retained for a 30-day grace window before cleanup.
      </p>
      <div style="text-align: center;">
        <a href="${escapeHtml(cleanAppUrl)}/products?tool=storedude" style="display: inline-block; background: #ffffff; color: #040508; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 30px; border-radius: 999px;">
          View Products →
        </a>
      </div>
    `
  );

  const text = `Hi ${name},\n\nYour StoreDude Cloud subscription has been canceled. You can reactivate anytime at ${cleanAppUrl}/products?tool=storedude`;
  return sendResendEmail({ to, subject, html, text });
}
