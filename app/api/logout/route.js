import { COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";

export async function POST() {
  const c = await cookies();
  c.delete(COOKIE);
  return Response.json({ ok: true });
}
