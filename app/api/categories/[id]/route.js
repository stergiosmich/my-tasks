import { db } from "@/lib/db";
import { isLoggedIn, unauthorized } from "@/lib/auth";

export async function PATCH(req, { params }) {
  if (!(await isLoggedIn())) return unauthorized();
  const id = Number((await params).id);
  const { name, color } = await req.json();
  const q = await db();
  await q`UPDATE categories SET name = coalesce(${name?.trim() || null}, name),
    color = coalesce(${color || null}, color) WHERE id = ${id}`;
  return Response.json({ ok: true });
}

export async function DELETE(req, { params }) {
  if (!(await isLoggedIn())) return unauthorized();
  const id = Number((await params).id);
  const q = await db();
  await q`DELETE FROM categories WHERE id = ${id}`;
  return Response.json({ ok: true });
}
