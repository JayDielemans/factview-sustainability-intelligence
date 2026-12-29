export type NaceSubItem = {
  code: string;
  label: string;
};

export type NaceCategory = {
  section: string;
  title: string;
  items: NaceSubItem[];
};

export type Step = 1 | 2 | 3;
export type SearchStatus = "idle" | "loading" | "success";
export type RapportageBasis = "individueel" | "geconsolideerd";
export type CertificatenStatus = "geen" | "wel";

export type Dochteronderneming = {
  id: string;
  naam: string;
  adres: string;
  postcode: string;
  plaats: string;
  land: string;
};

export type CertificaatScope =
  | { type: "gehele-groep" }
  | {
      type: "selectie";
      includeParent: boolean;
      dochterIds: string[];
};

export type Duurzaamheidscertificaat = {
  id: string;
  naam: string;
  uitgevendeInstantie?: string;
  beschrijving?: string;
  doorlopend: boolean;
  geldigTot?: string;
  scope?: CertificaatScope;
};

export type CompanyForm = {
  handelsnaam: string;
  registratieNummer: string;
  rechtsvorm: string;
  naceCode: string;
  adres: string;
  postcode: string;
  plaats: string;
  vestigingsland: string;
  fte: string;
  rapportageBasis: RapportageBasis;
  dochterondernemingen: Dochteronderneming[];
  certificatenStatus: CertificatenStatus;
  certificaten: Duurzaamheidscertificaat[];
};

export type FormErrors = Partial<Record<keyof CompanyForm, boolean>>;