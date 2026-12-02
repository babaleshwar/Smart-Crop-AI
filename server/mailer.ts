import nodemailer from 'nodemailer';
import type { RecommendationResult } from '../src/types/crop.ts';

function getSmtpConfig() {
  const user = process.env.SMTP_EMAIL?.trim() ?? '';
  const pass = process.env.SMTP_APP_PASSWORD?.replace(/\s+/g, '') ?? '';
  return { user, pass };
}

export function isEmailConfigured(): boolean {
  const { user, pass } = getSmtpConfig();
  return Boolean(user && pass);
}

function createTransporter() {
  const { user, pass } = getSmtpConfig();
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function sendLoginWelcomeEmail(params: {
  to: string;
  fullName: string;
  isNewUser: boolean;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'SMTP_EMAIL / SMTP_APP_PASSWORD not configured in .env' };
  }

  const { user } = getSmtpConfig();
  const transporter = createTransporter();
  const safeName = escapeHtml(params.fullName || params.to);
  const nowStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const subject = params.isNewUser
    ? 'Welcome to Smart Crop AI — Account Activated'
    : 'Smart Crop AI — New Sign-In Alert';

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 14px; overflow: hidden; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #065f46, #0f766e); padding: 24px; color: #ffffff;">
        <h1 style="margin: 0; font-size: 20px;">Smart Crop AI</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #d1fae5;">Precision Agronomy &amp; ML Crop Advisor</p>
      </div>
      <div style="padding: 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">Hi <strong>${safeName}</strong>,</p>
        <p>${
          params.isNewUser
            ? 'Your Google account is now connected to <strong>Smart Crop AI</strong>. You can run 22-crop Random Forest predictions, fetch live weather, and save your soil tests.'
            : 'We detected a successful Google sign-in to your <strong>Smart Crop AI</strong> workspace.'
        }</p>
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 14px; margin: 16px 0; font-size: 13px;">
          <div><strong>Account:</strong> ${escapeHtml(params.to)}</div>
          <div><strong>Time (IST):</strong> ${escapeHtml(nowStr)}</div>
          <div><strong>Auth Method:</strong> Google OAuth 2.0 (Verified)</div>
        </div>
        <p style="margin-bottom: 0; font-size: 12px; color: #64748b;">
          If this wasn't you, please review your Google Account security settings immediately.
        </p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Smart Crop AI" <${user}>`,
      to: params.to,
      subject,
      html,
    });
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMTP error';
    console.warn('[Smart Crop AI Mailer] Failed to send welcome email:', message);
    return { sent: false, reason: message };
  }
}

export async function sendCropReportEmail(params: {
  to: string;
  fullName: string;
  recommendation: RecommendationResult;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      reason: 'Gmail SMTP not configured. Add SMTP_EMAIL and SMTP_APP_PASSWORD in .env.',
    };
  }

  const { user } = getSmtpConfig();
  const transporter = createTransporter();
  const r = params.recommendation;

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 14px; overflow: hidden; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #065f46, #0f766e); padding: 24px; color: #ffffff;">
        <p style="margin: 0 0 6px; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #a7f3d0;">Smart Crop AI • Soil Report</p>
        <h1 style="margin: 0; font-size: 24px;">Recommended Crop: ${escapeHtml(r.crop)} (${r.confidence}%)</h1>
        <p style="margin: 4px 0 0; font-size: 13px; font-style: italic; color: #d1fae5;">${escapeHtml(r.scientificName)}</p>
      </div>
      <div style="padding: 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">Hello <strong>${escapeHtml(params.fullName || params.to)}</strong>,</p>
        <p>${escapeHtml(r.reason)}</p>

        <h3 style="font-size: 13px; text-transform: uppercase; color: #065f46; margin: 20px 0 8px;">Soil &amp; Weather Parameters</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #f8fafc; border: 1px solid #e2e8f0;">
          <tr>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Nitrogen (N):</strong> ${r.input.nitrogen} kg/ha</td>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Phosphorus (P):</strong> ${r.input.phosphorus} kg/ha</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Potassium (K):</strong> ${r.input.potassium} kg/ha</td>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Soil pH:</strong> ${r.input.ph}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px;"><strong>Temp / Humidity:</strong> ${r.input.temperature}°C / ${r.input.humidity}%</td>
            <td style="padding: 8px 12px;"><strong>Rainfall:</strong> ${r.input.rainfall} mm</td>
          </tr>
        </table>

        <h3 style="font-size: 13px; text-transform: uppercase; color: #065f46; margin: 20px 0 8px;">Agronomic Farming Guidance</h3>
        <ul style="padding-left: 18px; margin: 0;">
          <li><strong>Sowing:</strong> ${escapeHtml(r.guidance.sowing)}</li>
          <li><strong>Irrigation:</strong> ${escapeHtml(r.guidance.irrigation)}</li>
          <li><strong>Fertilizer:</strong> ${escapeHtml(r.guidance.fertilizer)}</li>
          <li><strong>Soil Care:</strong> ${escapeHtml(r.guidance.soilCare)}</li>
        </ul>

        <p style="margin-top: 20px; padding: 12px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; font-size: 12px; color: #92400e;">
          ${escapeHtml(r.disclaimer)}
        </p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Smart Crop AI" <${user}>`,
      to: params.to,
      subject: `Smart Crop AI Report: ${r.crop} (${r.confidence}% match)`,
      html,
    });
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMTP error';
    return { sent: false, reason: message };
  }
}
