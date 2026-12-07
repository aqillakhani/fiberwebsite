import "server-only";

const NOTIFY_TIMEOUT_MS = 5000;
const RESEND_ENDPOINT = "https://api.resend.com/emails";

export interface EmailMessage {
  from: string;
  to: string[];
  subject: string;
  text: string;
}

/** Sends a plain-text email through Resend. Throws on a missing key or a non-2xx response. */
export async function sendResendEmail({ from, to, subject, text }: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY not set");
  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ from, to, subject, text }),
    signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Resend responded ${response.status}`);
}
