export const appUrl = () => process.env.APP_URL || "http://localhost:3000";
// Sends through Resend when RESEND_API_KEY is set; otherwise prints the email to the server log.
export async function sendMail(to, subject, text) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.log(`[mail to ${to}] ${subject}\n${text}`); return; }
  await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM || "Found Letters <onboarding@resend.dev>", to, subject, text }),
  });
}
