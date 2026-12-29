import nodemailer from "nodemailer";

export async function sendTransactionalEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be configured.");

  const transporter = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  await transporter.sendMail({ from: `HiveFive <${user}>`, to, subject, html });
}