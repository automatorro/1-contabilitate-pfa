/** Toate sumele se păstrează în bani (număr întreg), ca să nu apară erori de rotunjire. */
export function toBani(value: string | number): number {
  const n = typeof value === "number" ? value : Number(value.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n)) throw new Error(`Sumă invalidă: ${value}`);
  return Math.round(n * 100);
}

/** Sumă din XML (cu punct zecimal, ex. "18.97"). */
export function toBaniDot(value: string | number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`Sumă invalidă: ${value}`);
  return Math.round(n * 100);
}
