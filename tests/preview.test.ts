import { readFileSync } from "node:fs";
import { zipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { previewImport } from "../src/lib/uber/preview";

const xml = readFileSync(new URL("./fixtures/trip.xml", import.meta.url), "utf8");

describe("previzualizare import", () => {
  it("recunoaște o arhivă ZIP cu facturi de curse", async () => {
    const zip = zipSync({ "driver-to-rider/a.xml": strToU8(xml) });
    const [item] = await previewImport([{ name: "facturi.zip", data: zip }]);
    expect(item.kind).toBe("trip_invoices");
    if (item.kind === "trip_invoices") {
      expect(item.invoices).toHaveLength(1);
      expect(item.netBani).toBe(2226);
    }
  });
  it("marchează fișierele necunoscute", async () => {
    const [item] = await previewImport([{ name: "x.txt", data: new Uint8Array() }]);
    expect(item.kind).toBe("unknown");
  });
});
