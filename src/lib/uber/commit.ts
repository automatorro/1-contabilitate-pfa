import { createHash } from "node:crypto";
import type { Queryable } from "../db";
import type { InputFile, PreviewItem } from "./preview";

export interface CommitResult {
  file: string;
  status: "importat" | "deja_importat" | "ignorat";
  detalii: string;
}

const sha256 = (d: Uint8Array) => createHash("sha256").update(d).digest("hex");

/**
 * Scrie în baza de date ce a recunoscut previzualizarea. Idempotent: același fișier
 * (după amprentă) sau aceeași factură (serie + număr) nu creează duplicate.
 * `db` trebuie să fie o tranzacție deschisă de apelant.
 */
export async function commitImport(
  db: Queryable,
  files: InputFile[],
  items: PreviewItem[],
): Promise<CommitResult[]> {
  const out: CommitResult[] = [];
  for (const item of items) {
    const file = files.find((f) => f.name === item.file);
    if (!file || item.kind === "unknown") {
      out.push({ file: item.file, status: "ignorat", detalii: item.kind === "unknown" ? item.reason : "fișier lipsă" });
      continue;
    }
    const hash = sha256(file.data);
    const imp = await db.query(
      "insert into importuri(nume_fisier, hash, tip) values ($1,$2,$3) on conflict (hash) do nothing returning id",
      [file.name, hash, item.kind],
    );
    if (imp.rows.length === 0) {
      out.push({ file: item.file, status: "deja_importat", detalii: "același fișier a mai fost importat" });
      continue;
    }
    const importId = imp.rows[0].id as string;

    if (item.kind === "trip_invoices") {
      let nou = 0;
      for (const i of item.invoices) {
        const r = await db.query(
          `insert into facturi_emise(serie, numar, data, client_nume, net_bani, tva_afisat_bani, total_bani, moneda, sursa, import_id)
           values ($1,$2,$3,$4,$5,$6,$7,$8,'uber',$9) on conflict (serie, numar) do nothing returning id`,
          [i.series, i.seq, i.issueDate, i.customerName, i.netBani, i.vatShownBani, i.totalBani, i.currency, importId],
        );
        nou += r.rows.length;
      }
      out.push({ file: item.file, status: "importat", detalii: `${nou} facturi noi din ${item.invoices.length}` });
    } else if (item.kind === "commission") {
      const c = item.invoice;
      let p = await db.query("select id from parteneri where cod_tva_ue = $1", [c.supplierVatId]);
      if (p.rows.length === 0) {
        p = await db.query(
          "insert into parteneri(nume, tip, tara, cod_tva_ue) values ('Uber B.V.','furnizor','NL',$1) returning id",
          [c.supplierVatId],
        );
      }
      const r = await db.query(
        `insert into cheltuieli(furnizor_id, tip_doc, numar, data, valoare_bani, categorie, taxare_inversa, import_id)
         values ($1,'factura',$2,$3,$4,'Comision Uber',$5,$6) on conflict (furnizor_id, numar) do nothing returning id`,
        [p.rows[0].id, c.number, c.issueDate, c.netBani, c.reverseCharge, importId],
      );
      out.push({ file: item.file, status: "importat", detalii: r.rows.length ? "comision înregistrat" : "comisionul exista deja" });
    } else if (item.kind === "weekly") {
      const w = item.summary;
      const r = await db.query(
        `insert into uber_saptamani(perioada_start, perioada_end, sold_initial_bani, castiguri_bani, numerar_bani, transfer_banca_bani, sold_final_bani, import_id)
         values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (perioada_start, perioada_end) do nothing returning id`,
        [w.periodStart, w.periodEnd, w.openingBani, w.earningsBani, w.cashCollectedBani, w.bankTransferBani, w.closingBani, importId],
      );
      out.push({ file: item.file, status: "importat", detalii: r.rows.length ? "situația săptămânii înregistrată" : "săptămâna exista deja" });
    }
  }
  return out;
}
