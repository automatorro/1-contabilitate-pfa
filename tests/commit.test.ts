import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { commitImport } from "../src/lib/uber/commit";
import type { PreviewItem, InputFile } from "../src/lib/uber/preview";
import { parseTripInvoice } from "../src/lib/uber/tripInvoice";
import { parseCommissionText } from "../src/lib/uber/commissionInvoice";
import { parseWeeklySummary } from "../src/lib/uber/weeklyStatement";

const fx = (n: string) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8");
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(new URL("../supabase/migrations/0001_etapa1.sql", import.meta.url), "utf8"));
});

const enc = (s: string) => new TextEncoder().encode(s);
const files: InputFile[] = [
  { name: "f.zip", data: enc("zip") },
  { name: "c.pdf", data: enc("comision") },
  { name: "w.pdf", data: enc("saptamana") },
];
const inv = parseTripInvoice(fx("trip.xml"));
const items: PreviewItem[] = [
  { kind: "trip_invoices", file: "f.zip", invoices: [inv], missing: [], netBani: inv.netBani },
  { kind: "commission", file: "c.pdf", invoice: parseCommissionText(fx("commission.txt")) },
  { kind: "weekly", file: "w.pdf", summary: parseWeeklySummary(fx("weekly.txt")) },
];

describe("scriere import", () => {
  it("scrie documentele și nu face dubluri la a doua încărcare", async () => {
    const first = await commitImport(db, files, items);
    expect(first.map((r) => r.status)).toEqual(["importat", "importat", "importat"]);
    const second = await commitImport(db, files, items);
    expect(second.map((r) => r.status)).toEqual(["deja_importat", "deja_importat", "deja_importat"]);

    expect((await db.query("select count(*)::int n from facturi_emise")).rows[0]).toEqual({ n: 1 });
    expect((await db.query("select count(*)::int n from cheltuieli")).rows[0]).toEqual({ n: 1 });
    expect((await db.query("select count(*)::int n from parteneri")).rows[0]).toEqual({ n: 1 });
    const c = (await db.query("select valoare_bani::int v, taxare_inversa t from cheltuieli")).rows[0];
    expect(c).toEqual({ v: 28558, t: true });
  });
});
