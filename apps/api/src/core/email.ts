import type { Bindings, Deps } from "../env";

export async function sendEmail(env: Bindings, deps: Deps, msg: { to: string; subject: string; text: string; html?: string }) {
  if (deps.sendEmail) return deps.sendEmail(msg);
  if (!env.RESEND_API_KEY) {
    console.log(`[email:dev] to=${msg.to} subject=${msg.subject}\n${msg.text}`);
    return;
  }
  const res = await deps.fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM ?? "Kenly <no-reply@kenly.dev>", to: msg.to, subject: msg.subject, text: msg.text, html: msg.html }),
  });
  if (!res.ok) throw new Error(`email failed: ${res.status}`);
}
