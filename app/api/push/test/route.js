import { db } from "@/lib/db";
import { isLoggedIn, unauthorized } from "@/lib/auth";
import { sendPushAll } from "@/lib/notify";

export async function POST() {
  if (!(await isLoggedIn())) return unauthorized();
  const q = await db();
  const r = await sendPushAll(q, { title: "Δοκιμή", body: "Οι ειδοποιήσεις δουλεύουν 👍", url: "/" });
  return Response.json(r);
}
