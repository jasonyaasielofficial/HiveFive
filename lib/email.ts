type Sender = { email: string; name?: string };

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
