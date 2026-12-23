import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseTripInvoice, missingSeq } from "../src/lib/uber/tripInvoice";
import { parseCommissionText } from "../src/lib/uber/commissionInvoice";
import { parseWeeklySummary } from "../src/lib/uber/weeklyStatement";

const fx = (n: string) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8");

describe("factură cursă", () => {
  it("citește seria, data și sumele în bani", () => {
    expect(parseTripInvoice(fx("trip.xml"))).toEqual({
      number: "FEDFJBAI-03-2026-0001957",
      series: "FEDFJBAI-03-2026",
      seq: 1957,
      issueDate: "2026-11-08",
      customerName: "Client Exemplu",
      netBani: 2226,
      vatShownBani: 468,
      totalBani: 2694,
      currency: "RON",
    });
  });
  it("găsește numerele lipsă din serie", () => {
    expect(missingSeq([1920, 1921, 1923, 1925])).toEqual([1922, 1924]);
  });
});

describe("factură comision Uber B.V.", () => {
  it("citește numărul, perioada și suma", () => {
    expect(parseCommissionText(fx("commission.txt"))).toEqual({
      number: "UBERDEF-FEDFJBAI-01-2026-0000052",
      issueDate: "2026-12-15",
      periodStart: "2026-12-07",
      periodEnd: "2026-12-13",
      netBani: 28558,
      reverseCharge: true,
      supplierVatId: "NL852071589B01",
    });
  });
});

describe("situație săptămânală", () => {
  it("citește sumarul", () => {
    expect(parseWeeklySummary(fx("weekly.txt"))).toEqual({
      periodStart: "2026-10-26",
      periodEnd: "2026-11-02",
      openingBani: 52924,
      earningsBani: 61098,
      cashCollectedBani: 19878,
      bankTransferBani: 52924,
      closingBani: 41720,
    });
  });
});
