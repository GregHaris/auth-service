import { Resend } from 'resend';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { SendEmailParams } from '@/types/email.types';

const resend = new Resend(env.RESEND_API_KEY);

const sendEmail = async ({ to, subject, html }: SendEmailParams): Promise<void> => {
  try {
    const { data, error } = await resend.emails.send({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
    });

    if (error) {
      logger.error('[Email] Failed to send', { error });
      return;
    }

    logger.info(`[Email] Sent to ${to} — ID: ${data?.id}`);
  } catch (err) {
    logger.error('[Email] Exception while sending', { error: err });
  }
};

export const sendVerificationOtp = async (email: string, otp: string): Promise<void> => {
  await sendEmail({
    to: email,
    subject: 'Verify your email address',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Verify your email address</h2>
        <p>Use the following code to verify your email:</p>
        <div style="background: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; letter-spacing: 8px; font-weight: bold;">${otp}</span>
        </div>
        <p>This code expires in <strong>15 minutes</strong>.</p>
        <p style="color: #888; font-size: 14px;">If you didn't create an account, you can ignore this email.</p>
      </div>
    `,
  });
};

export const sendPasswordResetLink = async (email: string, resetLink: string): Promise<void> => {
  await sendEmail({
    to: email,
    subject: 'Reset your password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Reset your password</h2>
        <p>You requested a password reset. Click the button below to create a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" 
             style="background: #0066ff; color: white; padding: 14px 32px; 
                    text-decoration: none; border-radius: 6px; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #888; font-size: 14px;">This link expires in <strong>1 hour</strong>.<br/>If you didn't request this, you can ignore this email.</p>
      </div>
    `,
  });
};
