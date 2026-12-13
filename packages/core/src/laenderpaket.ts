import { type KilometergeldAnbieter, kilometergeldDE } from "./kilometergeld.ts";
import { eigeneUstIdFehler, formatiereUstId } from "./zm.ts";

/**
 * Was ein Länderpaket an Stelle der deutschen Umsetzung liefern kann (#2359). Ein Fork wie Haben AT ersetzt die
 * länderspezifischen Felder in `apps/web/src/lib/land.ts` über `{ ...LAND_DE, ... }`. Was nicht überschrieben wird,
 * bleibt deutsch.
 */
export interface Land {
  kilometergeld: KilometergeldAnbieter;
  inland: string;
  firmenPlz: {
    muster: RegExp;
    meldung: string;
  };
  eigeneUstId: {
    muster: RegExp;
    meldung: string;
    beispiel: string;
    formatieren: (eingabe: string) => string;
    fehler: (eingabe: string) => string | null;
  };
}

export const LAND_DE: Land = {
  kilometergeld: kilometergeldDE,
  inland: "DE",
  firmenPlz: {
    muster: /^(\d{5})?$/,
    meldung: "PLZ hat fünf Ziffern",
  },
  eigeneUstId: {
    muster: /^DE\d{9}$/,
    meldung: "USt-IdNr. hat die Form DE123456789",
    beispiel: "DE123456789",
    formatieren: formatiereUstId,
    fehler: eigeneUstIdFehler,
  },
};
