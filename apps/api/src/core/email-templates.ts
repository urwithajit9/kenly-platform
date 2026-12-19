// HTML emails. Table layout with inline styles, because email clients ignore most CSS.
// Every template also returns a plain-text version, which Resend sends alongside the HTML.

const BRAND = "#4F46E5";
const INK = "#0F172A";
const MUTED = "#64748B";
const LINE = "#E2E8F0";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

/** Escapes text for HTML element content and attribute values. */
export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const p = (html: string, style = "") =>
  `<p style="margin:0 0 16px;font:16px/1.55 ${FONT};color:${INK};${style}">${html}</p>`;
const small = (html: string) => `<p style="margin:0 0 12px;font:13px/1.5 ${FONT};color:${MUTED};">${html}</p>`;
const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="border-radius:8px;background:${BRAND};">` +
  `<a href="${esc(href)}" style="display:inline-block;padding:12px 22px;font:600 16px/1.2 ${FONT};color:#ffffff;text-decoration:none;border-radius:8px;">${esc(label)}</a>` +
  `</td></tr></table>`;
const link = (href: string, label: string) => `<a href="${esc(href)}" style="color:${BRAND};text-decoration:underline;">${esc(label)}</a>`;

/** The shared frame: logo, white card, footer. preheader is the preview line shown in inbox lists. */
function layout(o: { webOrigin: string; preheader: string; heading: string; body: string; footer?: string }): string {
  const home = o.webOrigin.replace(/\/$/, "");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(o.heading)}</title></head>
<body style="margin:0;padding:0;background:#F1F5F9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F5F9;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 4px 16px;">
<a href="${esc(home)}" style="text-decoration:none;"><img src="${esc(home)}/icon-192.png" width="28" height="28" alt="" style="vertical-align:middle;border:0;border-radius:6px;"><span style="vertical-align:middle;margin-left:8px;font:700 18px/1 ${FONT};color:${INK};">Kenly</span></a>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid ${LINE};border-radius:12px;padding:32px 28px;">
<h1 style="margin:0 0 16px;font:700 22px/1.3 ${FONT};color:${INK};">${esc(o.heading)}</h1>
${o.body}
</td></tr>
<tr><td style="padding:16px 4px 0;">
${o.footer ?? ""}
<p style="margin:0;font:12px/1.5 ${FONT};color:${MUTED};">Kenly: quizzes for documentation. ${link(`${home}/privacy`, "Privacy")}</p>
</td></tr>
</table></td></tr></table>
</body></html>`;
}

export function badgeCodeEmail(o: { webOrigin: string; code: string; track: string; quizTitle: string; minutes: number }): EmailContent {
  const what = `the ${o.track} badge for “${o.quizTitle}”`;
  return {
    subject: `${o.code} is your Kenly badge code`,
    text: `Your code to claim ${what} is ${o.code}.\n\nIt expires in ${o.minutes} minutes. If you did not take this quiz, ignore this email.`,
    html: layout({
      webOrigin: o.webOrigin,
      preheader: `Your code is ${o.code}. It expires in ${o.minutes} minutes.`,
      heading: "Your badge code",
      body:
        p(`Enter this code on the quiz page to claim ${esc(what)}.`) +
        `<div style="margin:8px 0 24px;padding:18px 0;text-align:center;background:#EEF2FF;border-radius:10px;font:700 34px/1 ${MONO};letter-spacing:8px;color:${INK};">${esc(o.code)}</div>` +
        small(`It expires in ${o.minutes} minutes. If you did not take this quiz, ignore this email; no badge is issued without the code.`),
    }),
  };
}

export function badgeReadyEmail(o: {
  webOrigin: string; track: string; quizTitle: string; verifyUrl: string; manageUrl: string; imageUrl: string;
}): EmailContent {
  return {
    subject: `Your ${o.track} badge for ${o.quizTitle}`,
    text: `Your badge is ready.\n\nShare it: ${o.verifyUrl}\n\nManage it (keep this link private; it lets you hide or delete the badge): ${o.manageUrl}`,
    html: layout({
      webOrigin: o.webOrigin,
      preheader: `You passed the ${o.track} track of ${o.quizTitle}.`,
      heading: "Your badge is ready",
      body:
        p(`You passed the <b>${esc(o.track)}</b> track of <b>${esc(o.quizTitle)}</b>.`) +
        `<a href="${esc(o.verifyUrl)}" style="text-decoration:none;"><img src="${esc(o.imageUrl)}" width="504" alt="Your ${esc(o.track)} badge for ${esc(o.quizTitle)}" style="display:block;width:100%;max-width:504px;height:auto;margin:0 0 20px;border:0;border-radius:10px;"></a>` +
        button(o.verifyUrl, "View and share your badge") +
        `<div style="border-top:1px solid ${LINE};padding-top:16px;">` +
        small(`<b style="color:${INK};">Keep this link private.</b> It lets you change who sees the badge or delete it: ${link(o.manageUrl, "manage your badge")}.`) +
        small("The badge shows your name, track, score, number of questions and date. It never shows your email.") +
        `</div>`,
    }),
  };
}

export function privacyConfirmEmail(o: { webOrigin: string; kind: "delete" | "export"; email: string; link: string }): EmailContent {
  const verb = o.kind === "delete" ? "delete" : "export";
  return {
    subject: o.kind === "delete" ? "Confirm deleting your Kenly data" : "Confirm exporting your Kenly data",
    text: `Someone asked to ${verb} the data Kenly holds for ${o.email}. If that was you, open this link within 24 hours:\n\n${o.link}\n\nIf it was not you, ignore this email.`,
    html: layout({
      webOrigin: o.webOrigin,
      preheader: `Confirm the request to ${verb} your Kenly data.`,
      heading: o.kind === "delete" ? "Confirm deleting your data" : "Confirm exporting your data",
      body:
        p(`Someone asked to ${verb} the data Kenly holds for <b>${esc(o.email)}</b>. If that was you, confirm within 24 hours.`) +
        button(o.link, o.kind === "delete" ? "Confirm deletion" : "Confirm export") +
        small("If it was not you, ignore this email. Nothing changes without the confirmation."),
    }),
  };
}

export function ceilingEmail(o: { webOrigin: string; name: string; used: number; ceiling: number; reached: boolean }): EmailContent {
  const subject = o.reached ? `${o.name} reached its monthly Kenly limit` : `${o.name} is close to its monthly Kenly limit`;
  const line = `${o.name} has started ${o.used} of ${o.ceiling} quiz sessions this month.`;
  return {
    subject,
    text: `${line} Kenly is free; the limit only protects the service from abuse. Reply to this email if your traffic is genuine and we will raise it.`,
    html: layout({
      webOrigin: o.webOrigin,
      preheader: line,
      heading: o.reached ? "Monthly limit reached" : "Close to the monthly limit",
      body:
        p(esc(line)) +
        p("Kenly is free; the limit only protects the service from abuse. Reply to this email if your traffic is genuine and we will raise it."),
    }),
  };
}

export function webhookFailedEmail(o: { webOrigin: string; url: string; attempts: number; status: number }): EmailContent {
  const what = `We could not deliver a webhook to ${o.url} after ${o.attempts} attempts (last status ${o.status || "no response"}).`;
  return {
    subject: "A Kenly webhook delivery failed",
    text: `${what} Check the endpoint in Settings.`,
    html: layout({
      webOrigin: o.webOrigin,
      preheader: "A webhook delivery failed.",
      heading: "A webhook delivery failed",
      body: p(esc(what)) + button(`${o.webOrigin.replace(/\/$/, "")}/app/settings`, "Check the endpoint in Settings"),
    }),
  };
}

/**
 * Supabase Auth's own emails (sign-in link, first sign-in, invitation, email change), in the same
 * frame as Kenly's emails. Supabase fills the {{ .X }} placeholders when it sends them. Generated
 * into supabase/templates/ by `pnpm auth-emails`; paste each into Authentication → Emails → Templates.
 */
export function authEmailTemplates(webOrigin: string): Record<"magic_link" | "confirmation" | "invite" | "email_change", { subject: string; html: string }> {
  const url = "{{ .ConfirmationURL }}";
  const ignore = small("If you did not ask for this, ignore this email. Nothing changes without the link.");
  const fallback = small(`Button not working? Copy this address into your browser:<br><span style="word-break:break-all;">${url}</span>`);
  return {
    magic_link: {
      subject: "Your Kenly sign-in link",
      html: layout({
        webOrigin,
        preheader: "Sign in to your Kenly workspace. The link works once and expires soon.",
        heading: "Sign in to Kenly",
        body: p("Use this button to sign in to your workspace. No password needed.") + button(url, "Sign in to Kenly") +
          small("The link works once and expires in one hour.") + fallback + ignore,
      }),
    },
    confirmation: {
      subject: "Confirm your email for Kenly",
      html: layout({
        webOrigin,
        preheader: "Confirm your email to finish signing in to Kenly.",
        heading: "Welcome to Kenly",
        body: p("Confirm your email to finish signing in. Then you can create a workspace and run quizzes on your docs, free for every product.") +
          button(url, "Confirm and sign in") + small("The link works once and expires in one hour.") + fallback + ignore,
      }),
    },
    invite: {
      subject: "You are invited to a Kenly workspace",
      html: layout({
        webOrigin,
        preheader: "Accept the invitation to join a Kenly workspace.",
        heading: "You are invited",
        body: p("Someone added you to their Kenly workspace. Accept to sign in and see its quizzes.") +
          button(url, "Accept invitation") + fallback + ignore,
      }),
    },
    email_change: {
      subject: "Confirm your new email for Kenly",
      html: layout({
        webOrigin,
        preheader: "Confirm the new email address on your Kenly account.",
        heading: "Confirm your new email",
        body: p("Confirm that <b>{{ .NewEmail }}</b> should replace <b>{{ .Email }}</b> for signing in to Kenly.") +
          button(url, "Confirm new email") + fallback + ignore,
      }),
    },
  };
}
