import { toBani } from "../money";

export interface WeeklySummary {
  openingBani: number;
  earningsBani: number;
  cashCollectedBani: number;
  bankTransferBani: number;
  closingBani: number;
}

/** Citește sumarul de pe prima pagină a situației săptămânale Uber (text extras din PDF). */
export function parseWeeklySummary(text: string): WeeklySummary {
  const amount = (re: RegExp, what: string) => {
    const m = re.exec(text);
    if (!m) throw new Error(`Nu am găsit „${what}” în situația săptămânală`);
    return toBani(m[1]);
  };
  const A = "(-?[\\d.]+,\\d{2})\\s*RON";
  return {
    openingBani: amount(new RegExp(`Soldul inițial:[^\\n]*?${A}`), "Soldul inițial"),
    earningsBani: amount(new RegExp(`Câștigurile tale\\s+${A}`), "Câștigurile tale"),
    cashCollectedBani: amount(new RegExp(`Numerar încasat\\s+${A}`), "Numerar încasat"),
    bankTransferBani: amount(new RegExp(`S-a transferat în contul bancar[^\\n]*?${A}`), "Transfer bancar"),
    closingBani: amount(new RegExp(`Soldul final:[^\\n]*?${A}`), "Soldul final"),
  };
}
