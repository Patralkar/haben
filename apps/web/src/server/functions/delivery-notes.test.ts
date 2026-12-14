import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { getDeliveryNoteDetail } from "./delivery-notes.ts";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const kette = { middleware: () => kette, validator: () => kette, handler: (fn: unknown) => fn };
    return kette;
  },
}));
vi.mock("../middleware.ts", () => ({ authMiddleware: {} }));
vi.mock("../../lib/land.ts", () => ({ land: { inland: "NL" } }));
vi.mock("../modules/rechnungen/index.ts", () => ({
  deliveryNoteDraftSchema: z.unknown(),
  freeDeliveryNoteDraftSchema: z.unknown(),
  getDeliveryNote: async () => ({ status: "draft", confirmation: null, contactId: null }),
}));
vi.mock("../modules/stammdaten/index.ts", () => ({
  listContactChoices: async () => [{ id: "gespeichert" }, { id: "nur-auswahl" }],
  listContacts: async () => [{ id: "gespeichert", land: "FR", lieferanschriften: [{ name: "Lager", land: "FR" }] }],
  listUnits: async () => [],
  listArticles: async () => [],
  activeUnitLabels: () => [],
  articleOptions: () => [],
}));

describe("Kundenauswahl im freien Lieferschein", () => {
  it("verwendet das Installationsland, wenn zur Auswahl keine Kontaktdaten vorliegen", async () => {
    const detail = await getDeliveryNoteDetail({ data: "419c7431-7f70-4cf5-acd9-4c228e103ee4" });
    expect(detail.frei?.contacts).toEqual([
      { id: "gespeichert", land: "FR", lieferanschriften: [{ name: "Lager", land: "FR" }] },
      { id: "nur-auswahl", land: "NL", lieferanschriften: [] },
    ]);
  });
});
