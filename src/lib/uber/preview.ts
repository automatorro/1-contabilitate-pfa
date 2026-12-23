import { unzipSync, strFromU8 } from "fflate";
import { extractText } from "unpdf";
import { parseTripInvoice, missingSeq, type TripInvoice } from "./tripInvoice";
import { parseCommissionText, type CommissionInvoice } from "./commissionInvoice";
import { parseWeeklySummary, type WeeklySummary } from "./weeklyStatement";

export interface InputFile {
  name: string;
  data: Uint8Array;
}

export type PreviewItem =
  | { kind: "trip_invoices"; file: string; invoices: TripInvoice[]; missing: number[]; netBani: number }
  | { kind: "commission"; file: string; invoice: CommissionInvoice }
  | { kind: "weekly"; file: string; summary: WeeklySummary }
  | { kind: "unknown"; file: string; reason: string };

async function pdfText(data: Uint8Array): Promise<string> {
  const { text } = await extractText(data, { mergePages: true });
  return text;
}

/** Recunoaște fiecare fișier încărcat și îl citește, fără să scrie nimic în baza de date. */
export async function previewImport(files: InputFile[]): Promise<PreviewItem[]> {
  const out: PreviewItem[] = [];
  for (const f of files) {
    const lower = f.name.toLowerCase();
    try {
      if (lower.endsWith(".zip")) {
        const entries = unzipSync(f.data);
        const invoices = Object.entries(entries)
          .filter(([n]) => n.toLowerCase().endsWith(".xml"))
          .map(([, d]) => parseTripInvoice(strFromU8(d)));
        if (invoices.length === 0) {
          out.push({ kind: "unknown", file: f.name, reason: "Arhiva nu conține facturi XML" });
          continue;
        }
        out.push({
          kind: "trip_invoices",
          file: f.name,
          invoices,
          missing: missingSeq(invoices.map((i) => i.seq)),
          netBani: invoices.reduce((s, i) => s + i.netBani, 0),
        });
      } else if (lower.endsWith(".pdf")) {
        const text = await pdfText(f.data);
        if (/Numărul facturii:/.test(text)) {
          out.push({ kind: "commission", file: f.name, invoice: parseCommissionText(text) });
        } else if (/Situația de plată săptămânală/i.test(text)) {
          out.push({ kind: "weekly", file: f.name, summary: parseWeeklySummary(text) });
        } else {
          out.push({ kind: "unknown", file: f.name, reason: "PDF necunoscut (nu e comision sau situație Uber)" });
        }
      } else {
        out.push({ kind: "unknown", file: f.name, reason: "Tip de fișier neacceptat" });
      }
    } catch (e) {
      out.push({ kind: "unknown", file: f.name, reason: e instanceof Error ? e.message : String(e) });
    }
  }
  return out;
}
