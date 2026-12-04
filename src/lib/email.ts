import "server-only";
import { site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Sends a transactional email through the Resend HTTP API (no SDK needed).
 * Without RESEND_API_KEY (local dev) the email is printed to the console.
 * Never throws: a failed notification must not break the user's action.
 */
export async function sendEmail(to: string, subject: string, text: string, locale: Locale) {
  const t = getDict(locale);
  const manageUrl = `${site.url}/${locale}/account`;
  const html = `<!doctype html><html lang="${locale}"><body style="margin:0;background:#F8FAF5;font-family:Inter,Arial,sans-serif;color:#252525">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:20px;font-weight:800;color:#152D24;margin:0 0 24px">Pickle<span style="background:#152D24;color:#C9F568;border-radius:6px;padding:0 6px;margin-left:2px">NB</span></p>
<div style="background:#fff;border-radius:12px;padding:24px;line-height:1.6;font-size:15px">${esc(text).replace(/\n/g, "<br>")}</div>
<p style="font-size:13px;margin:24px 0 0"><a href="${manageUrl}" style="color:#152D24">${esc(t.email.manage)}</a></p>
<p style="font-size:12px;color:#6b7280;margin:8px 0 0">${esc(t.email.footer)}</p>
</div></body></html>`;

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:dev] to=${to} subject="${subject}"\n${text}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? `PickleNB <notifications@${site.domain}>`,
        to: [to],
        subject: `${subject} — ${site.name}`,
        text: `${text}\n\n${t.email.manage}: ${manageUrl}\n\n${t.email.footer}`,
        html,
      }),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
  } catch (e) {
    console.error("Resend request failed", e);
  }
}
