import { XMLParser } from "fast-xml-parser";
import { toBaniDot } from "../money";

export interface TripInvoice {
  number: string; // ex. FEDFJBAI-03-2026-0001920
  series: string; // ex. FEDFJBAI-03-2026
  seq: number; // ex. 1920
  issueDate: string; // YYYY-MM-DD
  customerName: string;
  netBani: number;
  vatShownBani: number; // TVA afișat în XML; în aplicație factura se înregistrează la valoarea netă
  totalBani: number;
  currency: string;
}

const parser = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true });

/** Citește o factură de cursă (UBL e-Factura, CIUS-RO) emisă de Uber în numele șoferului. */
export function parseTripInvoice(xml: string): TripInvoice {
  const inv = parser.parse(xml)?.Invoice;
  if (!inv) throw new Error("XML-ul nu este o factură UBL");
  const number = String(inv.ID);
  const m = /^(.*)-(\d+)$/.exec(number);
  if (!m) throw new Error(`Număr de factură neașteptat: ${number}`);
  const totals = inv.LegalMonetaryTotal;
  return {
    number,
    series: m[1],
    seq: Number(m[2]),
    issueDate: String(inv.IssueDate),
    customerName: String(inv.AccountingCustomerParty?.Party?.PartyLegalEntity?.RegistrationName ?? ""),
    netBani: toBaniDot(totals.TaxExclusiveAmount["#text"] ?? totals.TaxExclusiveAmount),
    vatShownBani: toBaniDot(inv.TaxTotal.TaxAmount["#text"] ?? inv.TaxTotal.TaxAmount),
    totalBani: toBaniDot(totals.PayableAmount["#text"] ?? totals.PayableAmount),
    currency: String(inv.DocumentCurrencyCode),
  };
}

/** Numerele care lipsesc dintr-o serie (după ce au fost importate facturile unei perioade). */
export function missingSeq(seqs: number[]): number[] {
  if (seqs.length === 0) return [];
  const have = new Set(seqs);
  const out: number[] = [];
  for (let i = Math.min(...seqs); i <= Math.max(...seqs); i++) if (!have.has(i)) out.push(i);
  return out;
}
