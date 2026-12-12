import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { buildVerificationEmailTemplate } from './email.templates';

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: 'smtp' | 'ethereal' | 'unconfigured';
  previewUrl: string | null;
  error?: string;
}

export const emailService = {
  isSmtpConfigured(): boolean {
    return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);
  },

  async sendVerificationEmail({
    to,
    name,
    verificationUrl,
  }: {
    to: string;
    name: string;
    verificationUrl: string;
  }): Promise<EmailDeliveryResult> {
    const template = buildVerificationEmailTemplate({ name, verificationUrl });

    if (this.isSmtpConfigured()) {
      try {
        const transporter = nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_PORT === 465,
          auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASSWORD,
          },
        });

        await transporter.sendMail({
          from: env.SMTP_FROM,
          to,
          subject: template.subject,
          text: template.text,
          html: template.html,
        });

        return { delivered: true, provider: 'smtp', previewUrl: null };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'SMTP delivery failed';
        if (env.NODE_ENV !== 'test') {
          console.error('SMTP email delivery failed:', message);
        }
        return {
          delivered: false,
          provider: 'smtp',
          previewUrl: null,
          error: `SMTP delivery failed: ${message}`,
        };
      }
    }

    if (env.SMTP_USE_ETHEREAL && env.NODE_ENV !== 'production') {
      try {
        const testAccount = await nodemailer.createTestAccount();
        const transporter = nodemailer.createTransport({
          host: testAccount.smtp.host,
          port: testAccount.smtp.port,
          secure: testAccount.smtp.secure,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        });

        const info = await transporter.sendMail({
          from: env.SMTP_FROM,
          to,
          subject: template.subject,
          text: template.text,
          html: template.html,
        });

        const previewUrl = nodemailer.getTestMessageUrl(info) || null;
        return { delivered: true, provider: 'ethereal', previewUrl };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Ethereal test mail failed';
        return {
          delivered: false,
          provider: 'ethereal',
          previewUrl: null,
          error: `Ethereal test mail unavailable: ${message}`,
        };
      }
    }

    return {
      delivered: false,
      provider: 'unconfigured',
      previewUrl: null,
      error:
        'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD (or SMTP_USE_ETHEREAL=true for local preview).',
    };
  },
};
