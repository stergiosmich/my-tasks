import { db } from "@/lib/db";
import { isLoggedIn, unauthorized } from "@/lib/auth";
import { clean } from "@/lib/tasks";

export async function PATCH(req, { params }) {
  if (!(await isLoggedIn())) return unauthorized();
  const id = Number((await params).id);
  const t = clean(await req.json());
  const q = await db();
  const [cur] = await q`SELECT id, title, notes, category_id, due_date::text AS due_date,
    remind_at, reminded, priority, done, done_at FROM tasks WHERE id = ${id}`;
  if (!cur) return Response.json({ error: "Δεν βρέθηκε" }, { status: 404 });
  const oldRemind = cur.remind_at ? new Date(cur.remind_at).toISOString() : null;
  const n = { ...cur, remind_at: oldRemind, ...t };
  if ("title" in t && !t.title) n.title = cur.title;
  // αν άλλαξε η ώρα υπενθύμισης, θα ξαναειδοποιήσει
  const reminded = n.remind_at !== oldRemind ? false : cur.reminded;
  const doneAt = n.done ? (cur.done ? cur.done_at : new Date().toISOString()) : null;
  await q`UPDATE tasks SET title=${n.title}, notes=${n.notes}, category_id=${n.category_id},
    due_date=${n.due_date}, remind_at=${n.remind_at}, reminded=${reminded}, priority=${n.priority},
    done=${n.done}, done_at=${doneAt} WHERE id=${id}`;
  return Response.json({ ok: true });
}

export async function DELETE(req, { params }) {
  if (!(await isLoggedIn())) return unauthorized();
  const id = Number((await params).id);
  const q = await db();
  await q`DELETE FROM tasks WHERE id = ${id}`;
  return Response.json({ ok: true });
}
