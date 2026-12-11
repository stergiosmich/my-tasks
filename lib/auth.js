import crypto from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "mt_session";

function secret() {
  return process.env.SESSION_SECRET || process.env.APP_PASSWORD || "dev";
}

export function makeToken() {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 180; // 180 μέρες
  const sig = crypto.createHmac("sha256", secret()).update(String(exp)).digest("hex");
  return `${exp}.${sig}`;
}

export function validToken(token) {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = crypto.createHmac("sha256", secret()).update(exp).digest("hex");
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}

export async function isLoggedIn() {
  const c = await cookies();
  return validToken(c.get(COOKIE)?.value);
}

export function checkPassword(pw) {
  const real = process.env.APP_PASSWORD || "";
  if (!real || typeof pw !== "string") return false;
  const a = crypto.createHash("sha256").update(pw).digest();
  const b = crypto.createHash("sha256").update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

export function unauthorized() {
  return Response.json({ error: "Δεν έχεις συνδεθεί" }, { status: 401 });
}
