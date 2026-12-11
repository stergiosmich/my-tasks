"use client";
import { useState } from "react";

export default function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (r.ok) location.reload();
    else {
      setErr((await r.json()).error || "Σφάλμα");
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <form onSubmit={submit} className="card">
        <h1>Εργασίες</h1>
        <input type="password" placeholder="Κωδικός" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        <button className="primary" disabled={busy}>{busy ? "..." : "Είσοδος"}</button>
        {err && <p className="err">{err}</p>}
      </form>
    </main>
  );
}
