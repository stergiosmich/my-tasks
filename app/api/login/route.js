import { checkPassword, makeToken, COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: "Λάθος κωδικός" }, { status: 401 });
  }
  const c = await cookies();
  c.set(COOKIE, makeToken(), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180,
  });
  return Response.json({ ok: true });
}
