import { db } from "@/lib/db";
import { sendPushAll, sendEmail } from "@/lib/notify";

export const dynamic = "force-dynamic";

// Καλείται κάθε 5 λεπτά από το cron-job.org: /api/cron?key=CRON_SECRET
export async function GET(req) {
  const key = new URL(req.url).searchParams.get("key");
  if (!process.env.CRON_SECRET || key !== process.env.CRON_SECRET)
    return Response.json({ error: "forbidden" }, { status: 403 });

  const q = await db();
  const out = { reminders: 0, digest: false };

  // 1) Υπενθυμίσεις (push)
  const due = await q`UPDATE tasks SET reminded = TRUE
    WHERE done = FALSE AND reminded = FALSE AND remind_at IS NOT NULL AND remind_at <= now()
    RETURNING id, title, notes`;
  for (const t of due) {
    await sendPushAll(q, { title: "⏰ " + t.title, body: t.notes?.slice(0, 120) || "Υπενθύμιση", url: "/" });
    out.reminders++;
  }

  // 2) Πρωινό email μία φορά τη μέρα, από 08:30 ώρα Ελλάδας
  const [{ today, hm }] = await q`SELECT (now() AT TIME ZONE 'Europe/Athens')::date::text AS today,
    to_char(now() AT TIME ZONE 'Europe/Athens', 'HH24:MI') AS hm`;
  const sendAt = process.env.DIGEST_TIME || "08:30";
  const [last] = await q`SELECT value FROM meta WHERE key = 'last_digest'`;
  if (hm >= sendAt && last?.value !== today) {
    const tasks = await q`SELECT t.title, t.notes, t.priority, t.due_date::text AS due_date, c.name AS cat
      FROM tasks t LEFT JOIN categories c ON c.id = t.category_id
      WHERE t.done = FALSE
      ORDER BY t.due_date NULLS LAST, t.priority, t.created_at`;
    const r = await sendEmail(`Εργασίες ${fmt(today)}`, digestHtml(tasks, today, process.env.APP_URL));
    if (r.ok) {
      await q`INSERT INTO meta (key, value) VALUES ('last_digest', ${today})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
      out.digest = true;
    } else out.digestError = r;
  }
  return Response.json(out);
}

function fmt(d) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function digestHtml(tasks, today, appUrl) {
  const groups = [
    ["🔴 Καθυστερημένες", tasks.filter((t) => t.due_date && t.due_date < today)],
    ["📅 Σήμερα", tasks.filter((t) => t.due_date === today)],
    ["⏭️ Επόμενες 7 μέρες", tasks.filter((t) => t.due_date && t.due_date > today && daysBetween(today, t.due_date) <= 7)],
    ["📝 Χωρίς ημερομηνία", tasks.filter((t) => !t.due_date)],
  ];
  const pr = { 1: "❗ ", 2: "", 3: "" };
  let html = `<div style="font-family:system-ui,sans-serif;max-width:560px">
    <h2 style="margin:0 0 12px">Καλημέρα! Εργασίες για ${fmt(today)}</h2>`;
  let any = false;
  for (const [title, list] of groups) {
    if (!list.length) continue;
    any = true;
    html += `<h3 style="margin:18px 0 6px">${title} (${list.length})</h3><ul style="padding-left:18px;margin:0">`;
    for (const t of list) {
      html += `<li style="margin:4px 0">${pr[t.priority]}<b>${esc(t.title)}</b>`;
      if (t.cat) html += ` <span style="color:#666">· ${esc(t.cat)}</span>`;
      if (t.due_date && t.due_date !== today) html += ` <span style="color:#666">· ${fmt(t.due_date)}</span>`;
      html += `</li>`;
    }
    html += `</ul>`;
  }
  if (!any) html += `<p>Δεν έχεις εκκρεμότητες 🎉</p>`;
  if (appUrl) html += `<p style="margin-top:20px"><a href="${esc(appUrl)}">Άνοιξε την εφαρμογή</a></p>`;
  return html + `</div>`;
}

function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}
