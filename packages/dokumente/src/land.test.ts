import { describe, expect, it } from "vitest";
import { sampleBuyer, sampleDocument, zeroRateLines } from "./samples.ts";
import { validateForFormat } from "./validate.ts";
import { buildEInvoice } from "./xml.ts";

const rechnung = sampleDocument({
  format: "xrechnung-ubl",
  buyer: { ...sampleBuyer, strasse: "Voorbeeldstraat 3", plz: "1012 AB", ort: "Amsterdam", land: "NL", ustId: "NL123456789B01" },
  lines: zeroRateLines,
  taxTreatment: "reverse_charge",
});
const inlandSperre = "Reverse Charge gilt nur für Kunden im EU-Ausland";

describe("Inlandsvorgabe für E-Rechnungen", () => {
  it("berücksichtigt den übergebenen Inlandscode in validateForFormat", () => {
    expect(validateForFormat(rechnung, "DE")).toEqual([]);
    expect(validateForFormat(rechnung, "NL")).toEqual([inlandSperre]);
  });

  it("berücksichtigt den übergebenen Inlandscode in buildEInvoice", async () => {
    await expect(buildEInvoice(rechnung, "NL")).rejects.toThrow(inlandSperre);
    const { xml } = await buildEInvoice(rechnung, "DE");
    expect(xml).toContain("NL123456789B01");
  });
});
