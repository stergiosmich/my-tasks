"use client";
import { useEffect, useMemo, useState, useCallback } from "react";

const PRIORITY = { 1: "Υψηλή", 2: "Κανονική", 3: "Χαμηλή" };
const VIEWS = [
  ["today", "Σήμερα"],
  ["upcoming", "Επόμενα"],
  ["nodate", "Χωρίς ημ/νία"],
  ["done", "Έγιναν"],
];

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(iso, n) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fmtDate(iso, today) {
  if (!iso) return "";
  if (iso === today) return "Σήμερα";
  if (iso === addDays(today, 1)) return "Αύριο";
  if (iso === addDays(today, -1)) return "Χθες";
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("el-GR", { weekday: "short", day: "numeric", month: "short" });
}
function toLocalInput(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function fmtRemind(ts) {
  return new Date(ts).toLocaleString("el-GR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}


function isoOf(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function at(daysAhead, h, m = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(h, m, 0, 0);
  return d;
}
function remindPresets() {
  const now = new Date();
  const inHour = new Date(now.getTime() + 60 * 60 * 1000);
  inHour.setSeconds(0, 0);
  const list = [["Σε 1 ώρα", inHour]];
  if (now.getHours() < 18) list.push(["Απόγευμα 18:00", at(0, 18)]);
  else if (now.getHours() < 21) list.push(["Βράδυ 21:00", at(0, 21)]);
  list.push(["Αύριο 09:00", at(1, 9)]);
  return list;
}

async function api(path, method = "GET", body) {
  const r = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) location.reload();
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Σφάλμα");
  return data;
}

export default function TaskApp({ vapidKey }) {
  const [tasks, setTasks] = useState([]);
  const [cats, setCats] = useState([]);
  const [view, setView] = useState("today");
  const [catFilter, setCatFilter] = useState(null);
  const [quick, setQuick] = useState("");
  const [editing, setEditing] = useState(null);
  const [settings, setSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const today = localToday();

  const load = useCallback(async () => {
    try {
      const d = await api("/api/tasks");
      setTasks(d.tasks);
      setCats(d.categories);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const catById = useMemo(() => Object.fromEntries(cats.map((c) => [c.id, c])), [cats]);

  const filtered = useMemo(() => {
    let l = tasks.filter((t) => (catFilter ? t.category_id === catFilter : true));
    if (view === "today") l = l.filter((t) => !t.done && t.due_date && t.due_date <= today);
    if (view === "upcoming") l = l.filter((t) => !t.done && t.due_date && t.due_date > today);
    if (view === "nodate") l = l.filter((t) => !t.done && !t.due_date);
    if (view === "done") l = l.filter((t) => t.done).sort((a, b) => (b.done_at || "").localeCompare(a.done_at || ""));
    return l;
  }, [tasks, view, catFilter, today]);

  const counts = useMemo(() => {
    const open = tasks.filter((t) => !t.done && (catFilter ? t.category_id === catFilter : true));
    return {
      today: open.filter((t) => t.due_date && t.due_date <= today).length,
      upcoming: open.filter((t) => t.due_date && t.due_date > today).length,
      nodate: open.filter((t) => !t.due_date).length,
    };
  }, [tasks, catFilter, today]);

  async function addQuick(e) {
    e.preventDefault();
    const title = quick.trim();
    if (!title) return;
    setQuick("");
    await api("/api/tasks", "POST", {
      title,
      category_id: catFilter,
      due_date: view === "today" ? today : null,
    });
    load();
  }

  async function toggle(t) {
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done: !t.done, done_at: new Date().toISOString() } : x)));
    await api(`/api/tasks/${t.id}`, "PATCH", { done: !t.done });
    load();
  }

  return (
    <main className="app">
      <header className="top">
        <h1>Εργασίες</h1>
        <button className="icon" onClick={() => setSettings(true)} aria-label="Ρυθμίσεις">⚙️</button>
      </header>

      <nav className="tabs">
        {VIEWS.map(([k, label]) => (
          <button key={k} className={view === k ? "on" : ""} onClick={() => setView(k)}>
            {label}
            {counts[k] ? <span className="badge">{counts[k]}</span> : null}
          </button>
        ))}
      </nav>

      <div className="chips">
        <button className={!catFilter ? "chip on" : "chip"} onClick={() => setCatFilter(null)}>Όλες</button>
        {cats.map((c) => (
          <button
            key={c.id}
            className={catFilter === c.id ? "chip on" : "chip"}
            style={{ "--c": c.color }}
            onClick={() => setCatFilter(catFilter === c.id ? null : c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {view !== "done" && (
        <form className="quick" onSubmit={addQuick}>
          <input
            placeholder={view === "today" ? "Νέα εργασία για σήμερα..." : "Νέα εργασία..."}
            value={quick}
            onChange={(e) => setQuick(e.target.value)}
          />
          <button className="primary" type="submit">+</button>
          <button type="button" onClick={() => setEditing({ title: quick, category_id: catFilter, priority: 2, due_date: view === "today" ? today : "" })}>
            Λεπτομέρειες
          </button>
        </form>
      )}

      {error && <p className="err">{error}</p>}
      {loading ? (
        <p className="empty">Φόρτωση...</p>
      ) : filtered.length === 0 ? (
        <p className="empty">{view === "done" ? "Τίποτα ακόμα." : "Καμία εργασία εδώ 🎉"}</p>
      ) : (
        <ul className="list">
          {filtered.map((t) => {
            const c = catById[t.category_id];
            const overdue = !t.done && t.due_date && t.due_date < today;
            return (
              <li key={t.id} className={`task p${t.priority} ${t.done ? "done" : ""}`}>
                <button className="check" onClick={() => toggle(t)} aria-label="Ολοκλήρωση">
                  {t.done ? "✓" : ""}
                </button>
                <div className="body" onClick={() => setEditing({ ...t, remind_at: toLocalInput(t.remind_at) })}>
                  <div className="title">
                    {t.priority === 1 && <span className="prio">❗</span>}
                    {t.title}
                  </div>
                  <div className="meta">
                    {c && <span className="cat" style={{ "--c": c.color }}>{c.name}</span>}
                    {t.due_date && <span className={overdue ? "late" : ""}>📅 {fmtDate(t.due_date, today)}</span>}
                    {t.remind_at && !t.done && <span>⏰ {fmtRemind(t.remind_at)}</span>}
                    {t.notes && <span>📝</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <TaskEditor
          task={editing}
          cats={cats}
          today={today}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setQuick("");
            load();
          }}
        />
      )}
      {settings && <Settings cats={cats} vapidKey={vapidKey} onClose={() => setSettings(false)} reload={load} />}
    </main>
  );
}

function TaskEditor({ task, cats, today, onClose, onSaved }) {
  const [t, setT] = useState({
    title: task.title || "",
    notes: task.notes || "",
    category_id: task.category_id || "",
    due_date: task.due_date || "",
    remind_at: task.remind_at || "",
    priority: task.priority || 2,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setT({ ...t, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    if (!t.title.trim()) return setErr("Γράψε τίτλο");
    setBusy(true);
    const body = {
      ...t,
      category_id: t.category_id ? Number(t.category_id) : null,
      due_date: t.due_date || null,
      remind_at: t.remind_at ? new Date(t.remind_at).toISOString() : null,
      priority: Number(t.priority),
    };
    try {
      if (task.id) await api(`/api/tasks/${task.id}`, "PATCH", body);
      else await api("/api/tasks", "POST", body);
      onSaved();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Διαγραφή της εργασίας;")) return;
    await api(`/api/tasks/${task.id}`, "DELETE");
    onSaved();
  }

  return (
    <div className="sheet-bg" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <h2>{task.id ? "Επεξεργασία" : "Νέα εργασία"}</h2>
        <label>Τίτλος<input value={t.title} onChange={set("title")} autoFocus={!task.id} /></label>
        <label>
          Κατηγορία
          <select value={t.category_id} onChange={set("category_id")}>
            <option value="">—</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <div className="row">
          <label>
            Ημερομηνία
            <input type="date" value={t.due_date} onChange={set("due_date")} />
          </label>
          <label>
            Προτεραιότητα
            <select value={t.priority} onChange={set("priority")}>
              {[1, 2, 3].map((p) => <option key={p} value={p}>{PRIORITY[p]}</option>)}
            </select>
          </label>
        </div>
        <div className="quickdates">
          <button type="button" onClick={() => setT({ ...t, due_date: today })}>Σήμερα</button>
          <button type="button" onClick={() => setT({ ...t, due_date: addDays(today, 1) })}>Αύριο</button>
          <button type="button" onClick={() => setT({ ...t, due_date: addDays(today, 7) })}>+1 εβδ.</button>
          <button type="button" onClick={() => setT({ ...t, due_date: "" })}>Καμία</button>
        </div>
        <label>
          Υπενθύμιση (ειδοποίηση στο κινητό)
          <input type="datetime-local" value={t.remind_at} onChange={set("remind_at")} />
        </label>
        <div className="quickdates">
          {remindPresets().map(([label, d]) => (
            <button key={label} type="button" onClick={() => setT({ ...t, remind_at: toLocalInput(d), due_date: t.due_date || isoOf(d) })}>
              {label}
            </button>
          ))}
          {t.remind_at && <button type="button" onClick={() => setT({ ...t, remind_at: "" })}>Χωρίς</button>}
        </div>
        <label>Σημειώσεις<textarea rows={4} value={t.notes} onChange={set("notes")} /></label>
        {err && <p className="err">{err}</p>}
        <div className="actions">
          {task.id && <button type="button" className="danger" onClick={remove}>Διαγραφή</button>}
          <span style={{ flex: 1 }} />
          <button type="button" onClick={onClose}>Άκυρο</button>
          <button className="primary" disabled={busy}>Αποθήκευση</button>
        </div>
      </form>
    </div>
  );
}

function urlBase64ToUint8Array(base64) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const b = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...b].map((c) => c.charCodeAt(0)));
}

function Settings({ cats, vapidKey, onClose, reload }) {
  const [msg, setMsg] = useState("");
  const [newCat, setNewCat] = useState("");

  async function enablePush() {
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        return setMsg("Στο iPhone: πρώτα Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας» και άνοιξε την εφαρμογή από εκεί.");
      }
      if (!vapidKey) return setMsg("Λείπει το VAPID key στις ρυθμίσεις του Vercel.");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setMsg("Δεν δόθηκε άδεια για ειδοποιήσεις.");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      await api("/api/push/subscribe", "POST", sub.toJSON());
      setMsg("Οι ειδοποιήσεις ενεργοποιήθηκαν ✅");
    } catch (e) {
      setMsg("Σφάλμα: " + e.message);
    }
  }

  async function testPush() {
    const r = await api("/api/push/test", "POST");
    setMsg(r.sent ? `Στάλθηκε σε ${r.sent} συσκευή/ές.` : r.error || "Καμία συσκευή δεν έχει ενεργοποιήσει ειδοποιήσεις.");
  }

  async function addCat(e) {
    e.preventDefault();
    if (!newCat.trim()) return;
    await api("/api/categories", "POST", { name: newCat, color: "#64748b" });
    setNewCat("");
    reload();
  }
  async function updateCat(c, patch) {
    await api(`/api/categories/${c.id}`, "PATCH", patch);
    reload();
  }
  async function deleteCat(c) {
    if (!confirm(`Διαγραφή κατηγορίας «${c.name}»; Οι εργασίες της μένουν χωρίς κατηγορία.`)) return;
    await api(`/api/categories/${c.id}`, "DELETE");
    reload();
  }
  async function logout() {
    await api("/api/logout", "POST");
    location.reload();
  }

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>Ρυθμίσεις</h2>
        <h3>Ειδοποιήσεις</h3>
        <div className="actions">
          <button className="primary" onClick={enablePush}>Ενεργοποίηση σε αυτή τη συσκευή</button>
          <button onClick={testPush}>Δοκιμή</button>
        </div>
        {msg && <p className="note">{msg}</p>}

        <h3>Κατηγορίες</h3>
        <ul className="catlist">
          {cats.map((c) => (
            <li key={c.id}>
              <input type="color" defaultValue={c.color} onBlur={(e) => e.target.value !== c.color && updateCat(c, { color: e.target.value })} />
              <input defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && updateCat(c, { name: e.target.value })} />
              <button className="icon" onClick={() => deleteCat(c)} aria-label="Διαγραφή">🗑️</button>
            </li>
          ))}
        </ul>
        <form className="quick" onSubmit={addCat}>
          <input placeholder="Νέα κατηγορία" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
          <button className="primary">+</button>
        </form>

        <div className="actions" style={{ marginTop: 24 }}>
          <button className="danger" onClick={logout}>Αποσύνδεση</button>
          <span style={{ flex: 1 }} />
          <button onClick={onClose}>Κλείσιμο</button>
        </div>
      </div>
    </div>
  );
}
