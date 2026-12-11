import { db } from "@/lib/db";
import { isLoggedIn, unauthorized } from "@/lib/auth";
import { listTasks, clean } from "@/lib/tasks";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isLoggedIn())) return unauthorized();
  const q = await db();
  const [tasks, categories] = await Promise.all([
    listTasks(q),
    q`SELECT * FROM categories ORDER BY sort, id`,
  ]);
  return Response.json({ tasks, categories });
}

export async function POST(req) {
  if (!(await isLoggedIn())) return unauthorized();
  const t = clean(await req.json());
  if (!t.title) return Response.json({ error: "Χρειάζεται τίτλος" }, { status: 400 });
  const q = await db();
  const [row] = await q`INSERT INTO tasks (title, notes, category_id, due_date, remind_at, priority)
    VALUES (${t.title}, ${t.notes || ""}, ${t.category_id ?? null}, ${t.due_date ?? null},
            ${t.remind_at ?? null}, ${t.priority ?? 2})
    RETURNING id`;
  return Response.json({ id: row.id });
}
