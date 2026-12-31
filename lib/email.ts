type Sender = { email: string; name?: string };

type EventReminderEmail = {
  title: string;
  description: string | null;
  dueDate: string;
  time: string;
  daysLeft: string;
  project: string | null;
  venue: string | null;
  eventUrl: string;
};

const htmlEntities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => htmlEntities[char]);

export function buildEventReminderEmail({
  title,
  description,
  dueDate,
  time,
  daysLeft,
  project,
  venue,
  eventUrl,
}: EventReminderEmail) {
  const summary = `${dueDate}${time ? ` at ${time}` : ""} (Sri Lanka time)`;
  const safeDescription = description?.trim()
    ? escapeHtml(description).replace(/\r\n?|\n/g, "<br>")
    : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <meta name="x-apple-disable-message-reformatting" content="yes">
    <title>${escapeHtml(title)} reminder</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(title)} is coming up ${escapeHtml(daysLeft.toLowerCase())}.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;">
      <tr>
        <td align="center" style="padding:32px 14px;">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:24px 28px;background-color:#2b1d45;">
                <p style="margin:0;color:#ffffff;font-size:19px;font-weight:700;letter-spacing:0.2px;">HiveFive</p>
                <p style="margin:6px 0 0;color:#d8c9ff;font-size:11px;font-weight:700;letter-spacing:1.6px;">EVENT REMINDER</p>
              </td>
            </tr>
            <tr>
              <td style="padding:30px 28px 12px;">
                <p style="margin:0 0 8px;color:#7c3aed;font-size:12px;font-weight:700;letter-spacing:1px;">${escapeHtml(daysLeft.toUpperCase())}</p>
                <h1 style="margin:0;color:#172033;font-size:26px;line-height:1.25;">${escapeHtml(title)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:12px 28px 18px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;">
                  <tr>
                    <td style="padding:16px 18px;">
                      <p style="margin:0;color:#6d28d9;font-size:11px;font-weight:700;letter-spacing:0.8px;">DATE &amp; TIME</p>
                      <p style="margin:6px 0 0;color:#2b1d45;font-size:16px;font-weight:700;">${escapeHtml(summary)}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            ${(project || venue) ? `<tr>
              <td style="padding:0 28px 16px;">
                ${project ? `<p style="margin:0 0 6px;color:#475569;font-size:14px;"><strong style="color:#172033;">Project:</strong> ${escapeHtml(project)}</p>` : ""}
                ${venue ? `<p style="margin:0;color:#475569;font-size:14px;"><strong style="color:#172033;">Location:</strong> ${escapeHtml(venue)}</p>` : ""}
              </td>
            </tr>` : ""}
            ${safeDescription ? `<tr>
              <td style="padding:0 28px 22px;color:#475569;font-size:14px;line-height:1.65;">${safeDescription}</td>
            </tr>` : ""}
            <tr>
              <td align="center" style="padding:8px 28px 30px;">
                <a href="${escapeHtml(eventUrl)}" style="display:inline-block;padding:13px 22px;background-color:#7c3aed;border-radius:9px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">View event details</a>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;background-color:#f8fafc;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#64748b;font-size:12px;line-height:1.6;">You’re receiving this reminder because you’re included in this event’s audience.</p>
                <p style="margin:8px 0 0;color:#64748b;font-size:11px;line-height:1.5;word-break:break-all;">
                  <a href="${escapeHtml(eventUrl)}" style="color:#6d28d9;text-decoration:underline;">${escapeHtml(eventUrl)}</a>
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0;color:#94a3b8;font-size:11px;">Everything happening. Everyone connected.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function getSender(value: string): Sender {
  const match = /^(.*?)\s*<([^<>]+)>$/.exec(value.trim());
  const email = (match?.[2] ?? value).trim();
  const name = match?.[1].trim().replace(/^["']|["']$/g, "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("EMAIL_FROM must be a valid email address or a name and email address.");
  }
  return { email, ...(name ? { name } : {}) };
}

export async function sendTransactionalEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const apiKey = process.env.BREVO_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("BREVO_API_KEY and EMAIL_FROM must be configured.");

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: getSender(from),
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });
  if (!response.ok) {
    throw new Error(`Brevo returned ${response.status}: ${(await response.text()).slice(0, 500)}`);
  }
}
