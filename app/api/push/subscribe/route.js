import { db } from "@/lib/db";
import { isLoggedIn, unauthorized } from "@/lib/auth";

export async function POST(req) {
  if (!(await isLoggedIn())) return unauthorized();
  const sub = await req.json();
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth)
    return Response.json({ error: "Άκυρη συνδρομή" }, { status: 400 });
  const q = await db();
  await q`INSERT INTO push_subscriptions (endpoint, p256dh, auth)
    VALUES (${sub.endpoint}, ${sub.keys.p256dh}, ${sub.keys.auth})
    ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`;
  return Response.json({ ok: true });
}
