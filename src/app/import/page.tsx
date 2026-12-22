"use client";
import { useState } from "react";

type Item = { kind: string; file: string; [k: string]: any };
const lei = (b: number) => (b / 100).toLocaleString("ro-RO", { minimumFractionDigits: 2 }) + " lei";

export default function ImportPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    const res = await fetch("/api/import", { method: "POST", body: fd });
    setItems((await res.json()).items ?? []);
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
      <p><em>Previzualizare: încă nu se scrie nimic în baza de date.</em></p>
    </main>
  );
}
