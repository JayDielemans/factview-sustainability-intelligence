import { DISCLOSURE_CODES, type DisclosureCode } from "@/types/providers";

export type ChatMessage = {
  role: "system" | "user";
  content: string;
};

export const VSME_SCOPE = `Basic Module:
        B1 Basis voor opstelling
        B2 Praktijken, beleid en toekomstige initiatieven voor de transitie naar een duurzamere economie
        B3 Energie en broeikasgasemissies
        B4 Vervuiling van lucht, water en bodem
        B5 Biodiversiteit
        B6 Water
        B7 Grondstoffengebruik, circulaire economie en afvalbeheer
        B8 Personeel: algemene kenmerken
        B9 Personeel: gezondheid en veiligheid
        B10 Personeel: beloning, cao-dekking en opleiding
        B11 Veroordelingen en boetes voor corruptie en omkoping

    Comprehensive Module:
        C1 Strategie: bedrijfsmodel en duurzaamheidsinitiatieven
        C2 Beschrijving van praktijken, beleid en toekomstige initiatieven
        C3 Reductiedoelen voor broeikasgassen en klimaattransitie
        C4 Klimaatrisico's
        C5 Aanvullende algemene personeelskenmerken
        C6 Aanvullende personeelsinformatie: mensenrechtenbeleid en -processen
        C7 Ernstige negatieve mensenrechtenincidenten
        C8 Omzet uit bepaalde sectoren en uitsluiting van EU-referentiebenchmarks
        C9 Genderdiversiteit in het bestuursorgaan`;

export const TRIAGE_SCHEMA = {
  type: "object",
  properties: {
    document_is_relevant: { type: "boolean" },
    relevant_disclosures: { type: "array", items: { type: "string", enum: DISCLOSURE_CODES } },
  },
  required: ["document_is_relevant", "relevant_disclosures"],
  additionalProperties: false,
};

export function getMessagesForScenario(step: "triage" | "dataExtraction", markdownText: string, disclosures: DisclosureCode[] = []): ChatMessage[] {
  
  const isTriage = step === "triage";
  const disclosureList = disclosures.join(", ");

  const detailedUserPrompt = isTriage
    ? `Je beoordeelt een document (aangeleverd als markdown) op relevantie voor een VSME-duurzaamheidsrapportage. Een document is relevant als het concrete informatie bevat die gebruikt kan worden voor een of meer VSME-disclosures. Als het relevant is, geef je aan om welke disclosures het gaat.`
    : `Je extraheert uit een document (aangeleverd als markdown) de datapunten die horen bij de opgegeven VSME-disclosures ${disclosureList}. Je koppelt elk datapunt aan de juiste disclosure en geeft per datapunt het paginanummer en de letterlijke zin waarin het datapunt staat, aangevuld met één of twee zinnen eromheen als context.`;

  const specificRules = isTriage
    ? 
      `- Baseer je oordeel op de inhoud van de hele tekst, van begin tot eind.
       - Gebruik uitsluitend informatie over de rapporterende onderneming zelf.
       - Eén disclosure met concrete inhoud is genoeg om het document relevant te noemen.
       - Neem een disclosure alleen op als de inhoud duidelijk bij die disclosure hoort. Bij twijfel laat je hem weg.`
    : 
      `- Gebruik uitsluitend informatie over de rapporterende onderneming zelf.
       - Neem een disclosure alleen op als de inhoud duidelijk bij die disclosure hoort. Bij twijfel laat je hem weg.
       - Neem alleen waarden op die letterlijk in het document genoemd worden.
       - Spreken twee waarden voor hetzelfde gegeven en hetzelfde jaar elkaar tegen, laat dat gegeven dan buiten de uitvoer.
       - Neem de eenheid over zoals het document die geeft (bijvoorbeeld kWh of MWh).
       - Neem 0 alleen op als het document die nul expliciet noemt. Een leeg veld of streepje in een tabel laat je buiten de uitvoer.
       - Neem alleen exacte waarden op`;

  const mappingText = isTriage
    ? 
       `- document_is_relevant: true als het document concrete informatie bevat voor minstens één VSME-disclosure, anders false.
        - relevant_disclosures: een array met de codes van de VSME-disclosures waarvoor het document concrete informatie bevat. Een code bestaat uit een hoofdletter (B of C) gevolgd door het nummer, zoals "B3" of "C9". Is het document niet relevant, geef dan een lege array terug.`
    : 
       `- datapoints: array met de gevonden datapunten. Elk datapunt is een eigen object dat bij precies één disclosure hoort. Is er niets gevonden, geef dan een lege array terug.
       
       Per datapunt:
        - disclosure: de code van de VSME-disclosure waaronder het datapunt valt, zoals "B3" of "C3".
        - datapoint_id: de identifier van het datapunt binnen deze disclosure, gekozen uit de toegestane id's voor die disclosure.
        - value: de waarde exact zoals het document die vermeldt, inclusief de schrijfwijze van het getal (bijvoorbeeld "84,6" of "1.250"). De eenheid staat in unit en niet in value.
        - unit: de eenheid van de waarde zoals het document die geeft, zoals "ton CO2e", "MWh", "FTE" of "%". Geef null als er geen eenheid bij hoort of het document er geen noemt.
        - year: het jaar waarop de waarde betrekking heeft, als geheel getal. Geef null als het document geen jaar bij dit gegeven noemt.
        - page_number: het paginanummer waarop het datapunt staat, als dat uit het document blijkt. Geef anders null terug.
        - evidence: de letterlijke zin uit het document waarin het datapunt staat, plus maximaal twee zinnen eromheen als context, exact gekopieerd. Staat het datapunt in een tabel, begin dan met "Tabel: " gevolgd door de titel en/of het nummer van de tabel (als bekend) en een puntkomma. Vermeld daarna "Rij {nummer}, Kolom {nummer}: " en kopieer dan de letterlijke tabelrij. Rij 1 is de eerste rij onder de kopregel en Kolom 1 is de meest linkse kolom.
        - confidence: "high" als waarde, eenheid en jaar alle drie duidelijk in de tekst vermeld staan. "medium" als waarde en eenheid duidelijk in de tekst vermeld staan, maar het jaartal ontbreekt. "low" als de eenheid en/of het jaartal ontbreken, of als de tekst vaag, dubbelzinnig of slecht leesbaar is. Twijfel je tussen "medium" en "low", kies dan "low".`;

  return [
    {
      role: "system",
      content: `## Rol\nJe bent een data-analist die gespecialiseerd is in duurzaamheidsrapportage voor de VSME-standaard (Voluntary sustainability reporting standard for non-listed SMEs) zoals die is opgesteld door EFRAG (European Financial Reporting Advisory Group)\n\n## Mapping\nMap de data naar dit exacte format\n${mappingText}`,
    },
    {
      role: "user",
      content: `## Instructie\n${detailedUserPrompt}\n\n## Specifieke regels\n${specificRules}\n\n## Tekst\n${markdownText}`,
    },
  ];
}

export function buildExtractionSchema(disclosures: DisclosureCode[]) {
  return {
    type: "object",
    properties: {
      datapoints: {
        type: "array",
        items: {
          type: "object",
          properties: {
            disclosure: { type: "string", enum: disclosures },
            datapoint_id: { type: "string" },
            value: { type: ["string", "null"] },
            unit: { type: ["string", "null"] },
            year: { type: ["integer", "null"] },
            page_number: { type: ["integer", "null"] },
            evidence: { type: ["string", "null"] },
            confidence: { type: "string", enum: ["high", "medium", "low", "not_found"] },
          },
          required: ["disclosure", "datapoint_id", "value", "unit", "year", "page_number", "evidence", "confidence"],
          additionalProperties: false,
        },
      },
    },
    required: ["datapoints"],
    additionalProperties: false,
  };
}

export function buildTriageMessages(markdownText: string): ChatMessage[] {
  return getMessagesForScenario("triage", markdownText);
}

export function buildExtractionMessages(markdownText: string, disclosures: DisclosureCode[]): ChatMessage[] {
    return getMessagesForScenario("dataExtraction", markdownText, disclosures);
}