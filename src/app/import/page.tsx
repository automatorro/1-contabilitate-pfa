"use client";
import { useState } from "react";

type Item = { kind: string; file: string; [k: string]: any };
const lei = (b: number) => (b / 100).toLocaleString("ro-RO", { minimumFractionDigits: 2 }) + " lei";

export default function ImportPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<{ file: string; status: string; detalii: string }[]>([]);
  const [error, setError] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setResults([]);
    setError("");
    setFiles(Array.from(files));
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    const res = await fetch("/api/import", { method: "POST", body: fd });
    setItems((await res.json()).items ?? []);
    setBusy(false);
  }

  async function confirm() {
    setBusy(true);
    setError("");
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    const res = await fetch("/api/import/confirm", { method: "POST", body: fd });
    const body = await res.json();
    if (!res.ok) setError(body.error ?? "Eroare la salvare");
    else setResults(body.results);
    setBusy(false);
  }

  return (
    <main>
      <h1>8. Import Uber</h1>
      <p>Încarcă arhiva ZIP cu facturile curselor, PDF-ul de comision Uber B.V. și situația săptămânală.</p>
      <input type="file" multiple accept=".zip,.pdf" onChange={(e) => onFiles(e.target.files)} />
      {busy && <p>Se citesc fișierele…</p>}
      <ul>
        {items.map((it, i) => (
          <li key={i}>
            <strong>{it.file}</strong>:{" "}
            {it.kind === "trip_invoices" && (
              <>
                {it.invoices.length} facturi de curse, {lei(it.netBani)} net
                {it.missing.length > 0 && <b> — lipsesc numerele {it.missing.join(", ")}</b>}
              </>
            )}
            {it.kind === "commission" && (
              <>comision Uber B.V. {it.invoice.number}, {it.invoice.periodStart} – {it.invoice.periodEnd}, {lei(it.invoice.netBani)}</>
            )}
            {it.kind === "weekly" && (
              <>situație săptămânală: transfer bancar {lei(it.summary.bankTransferBani)}, numerar {lei(it.summary.cashCollectedBani)}</>
            )}
            {it.kind === "unknown" && <>nerecunoscut ({it.reason})</>}
          </li>
        ))}
      </ul>
      {items.some((i) => i.kind !== "unknown") && results.length === 0 && (
        <button disabled={busy} onClick={confirm}>Confirmă și salvează</button>
      )}
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {results.length > 0 && (
        <>
          <h2>Rezultat</h2>
          <ul>
            {results.map((r, i) => (
              <li key={i}><strong>{r.file}</strong>: {r.status.replace("_", " ")} — {r.detalii}</li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
