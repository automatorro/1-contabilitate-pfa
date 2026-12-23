import { toBani } from "../money";

export interface CommissionInvoice {
  number: string; // ex. UBERDEF-FEDFJBAI-01-2026-0000052
  issueDate: string; // YYYY-MM-DD
  periodStart: string;
  periodEnd: string;
  netBani: number;
  reverseCharge: boolean;
  supplierVatId: string; // ex. NL852071589B01
}

const ro = (d: string) => d.split(".").reverse().join("-"); // 15.12.2026 -> 2026-12-15

/** Citește textul extras din PDF-ul facturii de comision Uber B.V. (taxare inversă). */
export function parseCommissionText(text: string): CommissionInvoice {
  const need = (re: RegExp, what: string) => {
    const m = re.exec(text);
    if (!m) throw new Error(`Nu am găsit ${what} în factura Uber`);
    return m;
  };
  const number = need(/Numărul facturii:\s*(\S+)/, "numărul facturii")[1];
  const issue = need(/Data facturii:\s*(\d{2}\.\d{2}\.\d{4})/, "data facturii")[1];
  const per = need(/Perioada de facturare:\s*(\d{2}\.\d{2}\.\d{4})\s*-\s*(\d{2}\.\d{2}\.\d{4})/, "perioada");
  const net = need(/Suma netă totală\s+([\d.,]+)\s*RON/, "suma netă totală")[1];
  const vat = need(/VAT:\s*([A-Z]{2}\w+)/, "codul de TVA al furnizorului")[1];
  return {
    number,
    issueDate: ro(issue),
    periodStart: ro(per[1]),
    periodEnd: ro(per[2]),
    netBani: toBani(net),
    reverseCharge: /Taxare\s+Inversă/i.test(text),
    supplierVatId: vat,
  };
}
