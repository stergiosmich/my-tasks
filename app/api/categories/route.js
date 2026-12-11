import { db } from "@/lib/db";
import { isLoggedIn, unauthorized } from "@/lib/auth";

export async function POST(req) {
  if (!(await isLoggedIn())) return unauthorized();
  const { name, color } = await req.json();
  if (!name?.trim()) return Response.json({ error: "Χρειάζεται όνομα" }, { status: 400 });
  const q = await db();
  const [row] = await q`INSERT INTO categories (name, color, sort)
    VALUES (${name.trim().slice(0, 60)}, ${color || "#64748b"}, (SELECT coalesce(max(sort),0)+1 FROM categories))
    RETURNING *`;
  return Response.json(row);
}
