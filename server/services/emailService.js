import { ENV } from '../config/env.js';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

export const sendOtpEmail = async ({ toEmail, toName, otp, purpose = 'login' }) => {
  const isReset = purpose === 'reset';
  const subject = isReset
    ? 'Reset Your WorkNest Password (OTP)'
    : 'Your WorkNest Login OTP';

  const title = isReset ? 'Password Reset Code' : 'Sign-In Verification Code';
  const subtitle = isReset
    ? 'Use the 6-digit OTP below to reset your WorkNest password.'
    : 'Use the 6-digit OTP below to sign in to your WorkNest account.';

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
      <h2 style="color: #4f46e5; margin: 0 0 8px 0;">WorkNest</h2>
      <h3 style="color: #0f172a; margin: 0 0 12px 0;">${title}</h3>
      <p style="color: #475569; font-size: 14px; line-height: 1.5;">
        Hi ${toName || 'there'},<br/>${subtitle}
      </p>
      <div style="margin: 24px 0; padding: 16px; background: #eef2ff; border-radius: 12px; text-align: center;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #312e81;">${otp}</span>
      </div>
      <p style="color: #64748b; font-size: 12px;">
        This code expires in <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.
      </p>
    </div>
  `;

  if (!ENV.BREVO.API_KEY || !ENV.BREVO.SENDER_EMAIL) {
    if (ENV.NODE_ENV === 'development') {
      console.warn(
        `[Brevo Dev Fallback] BREVO_API_KEY or BREVO_SENDER_EMAIL missing. ${purpose.toUpperCase()} OTP for ${toEmail}: ${otp}`
      );
      return { delivered: false, mode: 'dev-console' };
    }
    throw new Error('Email service is not configured. Set BREVO_API_KEY and BREVO_SENDER_EMAIL.');
  }

  const response = await fetch(BREVO_ENDPOINT, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': ENV.BREVO.API_KEY,
    },
    body: JSON.stringify({
      sender: {
        name: ENV.BREVO.SENDER_NAME,
        email: ENV.BREVO.SENDER_EMAIL,
      },
      to: [{ email: toEmail, name: toName || toEmail }],
      subject,
      htmlContent,
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    console.error(`[Brevo] API error (${response.status}):`, errBody || response.statusText);
    const message =
      ENV.NODE_ENV === 'production'
        ? 'Unable to send OTP email right now. Please try again later.'
        : `Brevo API error (${response.status}): ${errBody || response.statusText}`;
    throw new Error(message);
  }

  const data = await response.json().catch(() => ({}));
  return { delivered: true, mode: 'brevo', messageId: data.messageId };
};
