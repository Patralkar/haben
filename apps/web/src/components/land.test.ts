import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { land } from "../lib/land.ts";
import { ContactForm } from "./ContactForm.tsx";
import { anschriftWerte } from "./DeliveryAddressFields.tsx";
import { EMPTY_DETAILS, OutgoingTaxFields } from "./OutgoingTaxFields.tsx";
import { postanschriftFehler } from "./firma/Stammdaten.tsx";
import { firmaDaten } from "./firma/firma-daten.ts";
import { useSteuerangaben } from "./firma/steuerangaben.ts";

vi.mock("../lib/land.ts", async () => {
  const { LAND_DE } = await import("@haben/core");
  return {
    land: {
      ...LAND_DE,
      inland: "NL",
      firmenPlz: { muster: /^(\d{4})?$/, meldung: "PLZ hat vier Ziffern" },
      eigeneUstId: {
        muster: /^Test\d$/,
        meldung: "Kennung hat die Form Test1",
        beispiel: "Test1",
        formatieren: vi.fn((wert: string) => wert.trim().replace(/^test/i, "Test")),
        fehler: (wert: string) => (/^Test\d$/.test(wert) ? null : "Kennung nicht gültig"),
      },
    },
  };
});

// Das Formular selbst rendert mit seinen echten Feldern. Navigation und Serveraufrufe brauchen hier keinen Server.
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useBlocker: () => ({ status: "idle" }),
  useNavigate: () => vi.fn(),
  useRouter: () => ({}),
}));
vi.mock("@tanstack/react-start", async (original) => ({
  ...(await original<typeof import("@tanstack/react-start")>()),
  useServerFn: () => vi.fn(),
}));
vi.mock("../server/functions/contacts.ts", () => ({ saveContact: vi.fn(), findContactsByUstIdFn: vi.fn() }));

const company = { ustId: "", steuernummer: "", bundesland: null, finanzamt: "" } as Parameters<typeof useSteuerangaben>[0];

function SteuerangabenProbe({ erfasse }: { erfasse: (handler: () => void) => void }) {
  const feld = useSteuerangaben(company).felder(() => undefined).ustId;
  erfasse(() => feld.onWert(" test1 ", { formatieren: true, verlassen: true }));
  return null;
}

describe("Ländervorgaben in den Formularen", () => {
  it.each([
    ["NL", true],
    ["FR", false],
  ])("prüft den bestätigten Leistungsort %s gegen das Installationsland NL", (country, fehler) => {
    const html = renderToStaticMarkup(
      createElement(OutgoingTaxFields, {
        treatment: "eu_sonstige",
        details: { ...EMPTY_DETAILS, foreignPlace: { country, noForeignVat: true } },
        exemptionReason: "",
        kleinunternehmer: false,
        onTreatmentChange: () => {},
        onDetailsChange: () => {},
        onReasonChange: () => {},
      }),
    );
    expect(html.includes("den tatsächlichen Leistungsort im EU-Ausland")).toBe(fehler);
  });

  it("setzt bei einem neuen Kontakt NL voraus und übernimmt ein ausdrücklich vorgegebenes DE", () => {
    const formular = (land?: string) =>
      renderToStaticMarkup(createElement(ContactForm, { contact: null, onCancel: () => {}, ...(land ? { prefill: { land } } : {}) }));
    expect(formular()).toContain('name="land" value="NL"');
    expect(formular("DE")).toContain('name="land" value="DE"');
  });

  it("nimmt die Vorgabe nur für eine neue Lieferanschrift", () => {
    expect(anschriftWerte(null).land).toBe("NL");
    expect(anschriftWerte({ land: "DE" }).land).toBe("DE");
  });

  it("prüft die Postanschrift mit der Firmen-PLZ-Regel des Landes", () => {
    const anschrift = { adresszusatz: "", strasse: "Postfach 9", ort: "Testort", plz: " 1234 " };
    expect(postanschriftFehler(anschrift)).toEqual({ "postanschrift-strasse": null, "postanschrift-plz": null });
    expect(postanschriftFehler({ ...anschrift, plz: "10115" })["postanschrift-plz"]).toBe("PLZ hat vier Ziffern.");
  });

  it("verwendet den UID-Formatierer des Landes bei der Eingabe und beim Speichern", () => {
    let onBlur: (() => void) | undefined;
    renderToStaticMarkup(
      createElement(SteuerangabenProbe, {
        erfasse: (handler) => {
          onBlur = handler;
        },
      }),
    );
    onBlur!();
    expect(land.eigeneUstId.formatieren).toHaveBeenCalledWith(" test1 ");

    const form = new FormData();
    form.set("ustId", " test1 ");
    const daten = firmaDaten({
      form,
      company,
      rechtsform: "einzelunternehmen",
      skonto: [],
      fees: { "1": "", "2": "", "3": "" },
      privatanteile: { telefon: "", internet: "" },
    });
    expect(daten.ustId).toBe("Test1");
  });
});
