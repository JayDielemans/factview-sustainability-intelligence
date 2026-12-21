export const KVK_RECHTSVORMEN = [
  "Eenmanszaak",
  "Besloten Vennootschap (B.V.)",
  "Naamloze Vennootschap (N.V.)",
  "Vennootschap onder firma (V.O.F.)",
  "Commanditaire Vennootschap (C.V.)",
  "Maatschap",
  "Stichting",
  "Vereniging",
  "Coöperatie",
  "Overige rechtsvorm",
] as const;

export type NaceItem = {
  code: string;
  label: string;
};

export type NaceCategory = {
  section: string;
  title: string;
  items: NaceItem[];
};

export const NACE_CATEGORIES: NaceCategory[] = [
  {
    section: "A",
    title: "Landbouw, bosbouw en visserij",
    items: [
      { code: "01.11", label: "Teelt van granen, peulvruchten en oliehoudende zaden" },
      { code: "01.13", label: "Teelt van groenten, meloenen en wortel- en knolgewassen" },
      { code: "01.21", label: "Teelt van druiven en overige vruchten" },
      { code: "01.30", label: "Teelt van sierplanten en boomkwekerijgewassen" },
      { code: "01.41", label: "Houden van melkvee" },
      { code: "01.61", label: "Dienstverlening voor de akker- en tuinbouw" },
      { code: "02.10", label: "Bosbouw en bosexploitatie" },
      { code: "03.11", label: "Zee- en kustvisserij" },
    ],
  },
  {
    section: "B",
    title: "Winning van delfstoffen",
    items: [
      { code: "06.10", label: "Winning van aardolie" },
      { code: "06.20", label: "Winning van aardgas" },
      { code: "08.11", label: "Winning van natuursteen, kalksteen, gips en krijt" },
      { code: "08.12", label: "Winning van grind, zand, klei en kaolien" },
    ],
  },
  {
    section: "C",
    title: "Industrie",
    items: [
      { code: "10.11", label: "Verwerking en conservering van vlees" },
      { code: "10.51", label: "Zuivelindustrie en vervaardiging van kaas" },
      { code: "10.71", label: "Vervaardiging van brood en vers banketbakkerswerk" },
      { code: "11.05", label: "Vervaardiging van bier" },
      { code: "13.92", label: "Vervaardiging van geconfectioneerde artikelen van textiel" },
      { code: "16.23", label: "Vervaardiging van overig timmerwerk voor de bouw" },
      { code: "18.12", label: "Overige drukkerijen" },
      { code: "20.11", label: "Vervaardiging van industriële gassen en basischemicaliën" },
      { code: "22.21", label: "Vervaardiging van platen, vellen, buizen en profielen van kunststof" },
      { code: "25.11", label: "Vervaardiging van metalen constructiewerken en delen daarvan" },
      { code: "25.62", label: "Algemene metaalbewerking" },
      { code: "26.11", label: "Vervaardiging van elektronische componenten" },
      { code: "28.29", label: "Vervaardiging van overige machines en apparaten" },
      { code: "31.01", label: "Vervaardiging van bedrijfs- en winkelmeubels" },
    ],
  },
  {
    section: "D",
    title: "Productie en distributie van elektriciteit, gas en stoom",
    items: [
      { code: "35.11", label: "Productie van elektriciteit" },
      { code: "35.14", label: "Handel in elektriciteit" },
      { code: "35.30", label: "Productie en distributie van stoom en gekoelde lucht" },
    ],
  },
  {
    section: "E",
    title: "Winning en distributie van water; afval- en afvalwaterbeheer",
    items: [
      { code: "36.00", label: "Winning, behandeling en distributie van water" },
      { code: "37.00", label: "Afvoer en behandeling van afvalwater" },
      { code: "38.11", label: "Inzameling van onschadelijk afval" },
      { code: "38.32", label: "Terugwinning van gesorteerde materialen (recycling)" },
    ],
  },
  {
    section: "F",
    title: "Bouwnijverheid",
    items: [
      { code: "41.10", label: "Ontwikkeling van bouwprojecten" },
      { code: "41.20", label: "Algemene burgerlijke en utiliteitsbouw" },
      { code: "42.11", label: "Wegenbouw en stratenmaken" },
      { code: "43.21", label: "Elektrotechnische bouwinstallatie" },
      { code: "43.22", label: "Loodgieters- en fitterswerk; installatie van sanitair en verwarming" },
      { code: "43.32", label: "Bouwtimmerwerk" },
      { code: "43.34", label: "Schilderen en glaszetten" },
      { code: "43.91", label: "Dakdekken en bouwen van dakconstructies" },
    ],
  },
  {
    section: "G",
    title: "Groot- en detailhandel; reparatie van auto's",
    items: [
      { code: "45.11", label: "Handel in en reparatie van personenauto's en lichte bedrijfsauto's" },
      { code: "45.20", label: "Onderhoud en reparatie van motorvoertuigen" },
      { code: "46.31", label: "Groothandel in groenten en fruit" },
      { code: "46.42", label: "Groothandel in kleding en schoeisel" },
      { code: "46.51", label: "Groothandel in computers, randapparatuur en software" },
      { code: "46.73", label: "Groothandel in hout, sanitair en overige bouwmaterialen" },
      { code: "47.11", label: "Supermarkten en dergelijke winkels met algemeen assortiment" },
      { code: "47.71", label: "Winkels in kleding" },
      { code: "47.91", label: "Detailhandel via postorderbedrijven of via internet (webwinkels)" },
    ],
  },
  {
    section: "H",
    title: "Vervoer en opslag",
    items: [
      { code: "49.32", label: "Vervoer per taxi" },
      { code: "49.41", label: "Goederenvervoer over de weg" },
      { code: "50.20", label: "Zee- en kustvaart (vracht- en tankvaart)" },
      { code: "52.10", label: "Opslag in distributiecentra en overige opslag" },
      { code: "52.29", label: "Expediteurs, cargadoors en overige tussenpersonen in het goederenvervoer" },
      { code: "53.20", label: "Post- en koeriersdiensten" },
    ],
  },
  {
    section: "I",
    title: "Logies-, maaltijd- en drankverstrekking (Horeca)",
    items: [
      { code: "55.10", label: "Hotels en dergelijke accommodaties" },
      { code: "55.30", label: "Kampeerterreinen" },
      { code: "56.10", label: "Restaurants en eetgelegenheden" },
      { code: "56.21", label: "Eventcatering" },
      { code: "56.30", label: "Cafés en bars" },
    ],
  },
  {
    section: "J",
    title: "Informatie en communicatie (IT & Media)",
    items: [
      { code: "58.11", label: "Uitgeven van boeken" },
      { code: "58.29", label: "Uitgeven van overige software" },
      { code: "59.11", label: "Productie van films en televisieprogramma's" },
      { code: "61.10", label: "Draadgebonden telecommunicatie" },
      { code: "62.01", label: "Ontwikkelen, produceren en uitgeven van software" },
      { code: "62.02", label: "Advisering op het gebied van informatietechnologie" },
      { code: "62.03", label: "Beheer van computerfaciliteiten" },
      { code: "62.09", label: "Overige dienstverlenende activiteiten op het gebied van IT" },
      { code: "63.11", label: "Gegevensverwerking, webhosting en aanverwante activiteiten" },
      { code: "63.12", label: "Webportalen" },
    ],
  },
  {
    section: "K",
    title: "Financiële instellingen en verzekeringen",
    items: [
      { code: "64.20", label: "Financiële holdings" },
      { code: "64.99", label: "Overige financiële dienstverlening" },
      { code: "65.12", label: "Schadeverzekeringen" },
      { code: "66.19", label: "Overige ondersteunende activiteiten voor financiële dienstverlening" },
      { code: "66.22", label: "Assurantietussenpersonen" },
    ],
  },
  {
    section: "L",
    title: "Verhuur van en handel in onroerend goed",
    items: [
      { code: "68.10", label: "Koop en verkoop van eigen onroerend goed" },
      { code: "68.20", label: "Verhuur van onroerend goed" },
      { code: "68.31", label: "Bemiddeling bij koop, verkoop en verhuur van onroerend goed (makelaars)" },
      { code: "68.32", label: "Beheer van onroerend goed" },
    ],
  },
  {
    section: "M",
    title: "Advisering, onderzoek en overige specialistische zakelijke dienstverlening",
    items: [
      { code: "69.10", label: "Rechtskundige dienstverlening (advocaten en notarissen)" },
      { code: "69.20", label: "Accountancy, belastingadvisering en administratie" },
      { code: "70.10", label: "Holdings (geen financiële)" },
      { code: "70.21", label: "Public relationsbureaus" },
      { code: "70.22", label: "Advisering op het gebied van management en bedrijfsvoering" },
      { code: "71.11", label: "Architecten" },
      { code: "71.12", label: "Ingenieurs en overig technisch ontwerp en advies" },
      { code: "72.19", label: "Speur- en ontwikkelingswerk op het gebied van natuurwetenschappen" },
      { code: "73.11", label: "Reclamebureaus" },
      { code: "73.20", label: "Markt- en opinieonderzoekbureaus" },
      { code: "74.10", label: "Industrieel ontwerp en vormgeving" },
      { code: "74.20", label: "Fotografie" },
    ],
  },
  {
    section: "N",
    title: "Verhuur van roerende goederen en overige zakelijke dienstverlening",
    items: [
      { code: "77.11", label: "Verhuur en lease van personenauto's en lichte bedrijfsauto's" },
      { code: "77.32", label: "Verhuur en lease van machines en werktuigen voor de bouw" },
      { code: "78.10", label: "Arbeidsbemiddeling" },
      { code: "78.20", label: "Uitzendbureaus" },
      { code: "79.11", label: "Reisbemiddeling en reisorganisatie" },
      { code: "80.10", label: "Particuliere beveiliging" },
      { code: "81.21", label: "Interieurreiniging van gebouwen" },
      { code: "81.30", label: "Landschapsverzorging (hoveniers)" },
      { code: "82.11", label: "Gecombineerde administratieve diensten" },
    ],
  },
  {
    section: "O",
    title: "Openbaar bestuur, overheidsdiensten en verplichte sociale verzekeringen",
    items: [
      { code: "84.11", label: "Algemeen overheidsbestuur" },
      { code: "84.13", label: "Ondersteuning van economische activiteiten door de overheid" },
    ],
  },
  {
    section: "P",
    title: "Onderwijs",
    items: [
      { code: "85.20", label: "Primair en speciaal onderwijs" },
      { code: "85.31", label: "Algemeen vormend voortgezet onderwijs" },
      { code: "85.42", label: "Hoger onderwijs" },
      { code: "85.59", label: "Bedrijfsopleiding en training (overig onderwijs)" },
    ],
  },
  {
    section: "Q",
    title: "Gezondheids- en welzijnszorg",
    items: [
      { code: "86.10", label: "Ziekenhuizen" },
      { code: "86.21", label: "Praktijken van huisartsen" },
      { code: "86.23", label: "Praktijken van tandartsen" },
      { code: "86.91", label: "Praktijken van fysiotherapeuten en overige paramedici" },
      { code: "87.10", label: "Verpleeghuizen" },
      { code: "88.91", label: "Kinderopvang en peuterspeelzalen" },
    ],
  },
  {
    section: "R",
    title: "Cultuur, sport en recreatie",
    items: [
      { code: "90.01", label: "Beoefening van podiumkunst" },
      { code: "90.03", label: "Schrijven en overige scheppende kunst" },
      { code: "93.11", label: "Exploitatie van sportaccommodaties" },
      { code: "93.13", label: "Fitnesscentra" },
      { code: "93.29", label: "Overige recreatie en amusement" },
    ],
  },
  {
    section: "S",
    title: "Overige dienstverlening",
    items: [
      { code: "94.99", label: "Overige belangen- en ideële organisaties" },
      { code: "95.11", label: "Reparatie van computers en randapparatuur" },
      { code: "96.02", label: "Haar- en schoonheidsverzorging" },
      { code: "96.09", label: "Overige persoonlijke dienstverlening" },
    ],
  },
];