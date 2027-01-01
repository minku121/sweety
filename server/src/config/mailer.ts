import "dotenv/config";
import nodemailer from "nodemailer";

const smtpUser = process.env.SMTP_USER?.trim();
const smtpPass = process.env.SMTP_PASS?.trim();
const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

export const isMailerConfigured = Boolean(smtpUser && smtpPass);

const transporter = isMailerConfigured
  ? nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    })
  : null;

export interface ReminderEmailPayload {
  to: string;
  name: string;
  date: string;
  count: number;
  missingSlots: string[];
}

export async function sendReminderEmail({
  to,
  name,
  date,
  count,
  missingSlots,
}: ReminderEmailPayload) {
  if (!transporter || !smtpFrom) {
    console.log(
      `[Reminder] SMTP not configured — skipped email to ${to} (${count}/4 logged on ${date})`
    );
    return { sent: false as const, reason: "SMTP_NOT_CONFIGURED" };
  }

  const missingList = missingSlots.join(", ");
  const subject = `Sweety reminder: ${count}/4 glucose readings logged today`;
  const text = [
    `Hi ${name},`,
    "",
    `You have logged ${count} of 4 glucose readings for ${date}.`,
    `Missing slots: ${missingList}.`,
    "",
    "Open Sweety to add your remaining readings.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #1a1a18; max-width: 480px; line-height: 1.5;">
      <p>Hi ${name},</p>
      <p>You have logged <strong>${count} of 4</strong> glucose readings for <strong>${date}</strong>.</p>
      <p>Missing slots: ${missingList}.</p>
      <p style="color: #525252; font-size: 13px; margin-top: 20px;">Sweety daily reminder</p>
    </div>
  `.trim();

  await transporter.sendMail({
    from: smtpFrom,
    to,
    subject,
    text,
    html,
  });

  return { sent: true as const };
}
