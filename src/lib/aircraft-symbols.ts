export type AircraftSymbol = { index: number; scale: number };

const rules: [RegExp, number][] = [
  [/\bAN[- ]?225\b/, 1],
  [/\bA[- ]?380\b/, 2],
  [/\b747\b|\bAN[- ]?124\b/, 3],
  [/\b(?:B)?777\b/, 4],
  [/\b(?:B)?720\b|\b(?:B)?707\b|\bKC[- ]?135\b|\bDC[- ]?8\b|\bA[- ]?340\b/, 5],
  [/\b(?:B)?767\b|\bA[- ]?30[01]\b|\bA[- ]?310\b/, 6],
  [/\bMD[- ]?11\b|\bDC[- ]?10\b/, 7],
  [/\bBELUGA\b/, 8],
  [/\b(?:B)?757\b/, 9],
  [/\bBAE[- ]?146\b|\bIL[- ]?76\b/, 11],
  [/\b(?:B)?737\b/, 10],
  [
    /\bMD[- ]?8[0-9]\b|\bMD[- ]?90\b|\bDC[- ]?9\b|\bIL[- ]?62\b|\bCRJ\b|\b(?:B)?727\b|\bTU[- ]?(?:134|154)\b|\bFOKKER\s+(?:70|100)\b/,
    12,
  ],
  [/\bA[- ]?3(?:18|19|20|21)/, 13],
  [/\bDASH[- ]?[78]\b|\bDHC[- ]?[78]\b|\bQ400\b|\bATR[- ]?(?:42|72)\b|\bC[- ]?130\b|\bA[- ]?400\b/, 14],
  [
    /\bF[- ]?(?:14|15|16|18|22|35)\b|\bMIG[- ]?\d+\b|\bSU[- ]?(?:27|30|33|35|57)\b|\bRAFALE\b|\bEUROFIGHTER\b|\bTYPHOON\b|\bGRIPEN\b|\bMIRAGE\b|\bTORNADO\b|\bHARRIER\b|\bFIGHTER\b/,
    17,
  ],
  [
    /\bLEARJET\b|\bGULFSTREAM\b|\bCITATION\b|\bCHALLENGER\b|\bGLOBAL\s+(?:EXPRESS|\d)\b|\bFALCON\b|\bPHENOM\b|\bLEGACY\b|\bHAWKER\b|\bPRIVATE\s+JET\b/,
    15,
  ],
  [
    /\bCESSNA\b|\bBEECH(?:CRAFT)?\b|\bBARON\b|\bBONANZA\b|\bKING\s+AIR\b|\bPIPER\b|\bCIRRUS\b|\bDIAMOND\b|\bTBM\b|\bPC[- ]?12\b|\bC[- ]?1(?:52|72|82)\b|\bC[- ]?208\b|\bPA[- ]?28\b|\bSR2[02]\b/,
    16,
  ],
  [/\bCONCORDE\b/, 18],
];

/** Matches GeoFS's human-readable aircraft names to the requested symbol sheet. */
export function aircraftSymbol(aircraft: string | null | undefined): AircraftSymbol {
  const name = (aircraft ?? "").toUpperCase().replace(/[_/]+/g, " ");
  const match = rules.find(([pattern]) => pattern.test(name));
  const index = match?.[1] ?? 10;
  const widebody = [1, 2, 3, 4, 5, 6, 7, 8, 17].includes(index);
  return { index, scale: /\bIL[- ]?76\b/.test(name) ? 1.5 : widebody ? 1.5 : 1 };
}
