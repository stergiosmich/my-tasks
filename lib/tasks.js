// Κοινό SELECT ώστε οι ημερομηνίες να έρχονται ως κείμενο
export async function listTasks(q) {
  return q`SELECT id, title, notes, category_id, due_date::text AS due_date,
      remind_at, reminded, priority, done, done_at, created_at
    FROM tasks
    WHERE done = FALSE OR done_at > now() - interval '30 days'
    ORDER BY done, due_date NULLS LAST, priority, created_at`;
}

export function clean(body) {
  const out = {};
  if ("title" in body) out.title = String(body.title || "").trim().slice(0, 300);
  if ("notes" in body) out.notes = String(body.notes || "").slice(0, 5000);
  if ("category_id" in body) out.category_id = body.category_id ? Number(body.category_id) : null;
  if ("due_date" in body) out.due_date = /^\d{4}-\d{2}-\d{2}$/.test(body.due_date || "") ? body.due_date : null;
  if ("remind_at" in body) {
    const d = body.remind_at ? new Date(body.remind_at) : null;
    out.remind_at = d && !isNaN(d) ? d.toISOString() : null;
  }
  if ("priority" in body) out.priority = [1, 2, 3].includes(Number(body.priority)) ? Number(body.priority) : 2;
  if ("done" in body) out.done = !!body.done;
  return out;
}
