import webpush from "web-push";

let configured = false;
function setup() {
  if (configured) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(`mailto:${process.env.DIGEST_EMAIL || "me@example.com"}`, pub, priv);
  configured = true;
  return true;
}

export async function sendPushAll(q, payload) {
  if (!setup()) return { sent: 0, error: "Λείπουν τα VAPID keys" };
  const subs = await q`SELECT * FROM push_subscriptions`;
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload)
      );
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await q`DELETE FROM push_subscriptions WHERE id = ${s.id}`;
      }
    }
  }
  return { sent };
}

export async function sendEmail(subject, html) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.DIGEST_EMAIL;
  if (!key || !to) return { ok: false, error: "Λείπει RESEND_API_KEY ή DIGEST_EMAIL" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Εργασίες <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
    }),
  });
  return { ok: res.ok, status: res.status, body: res.ok ? undefined : await res.text() };
}
