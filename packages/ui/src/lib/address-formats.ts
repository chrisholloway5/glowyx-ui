import { countryName } from "./region-data.js";

/** An address in parts. Leave out what there isn't. */
export interface Address {
  name?: string | undefined;
  company?: string | undefined;
  /** Street and number, or whatever comes first. */
  line1?: string | undefined;
  line2?: string | undefined;
  line3?: string | undefined;
  /** A part of the city that the mail needs in some countries: suburb, neighbourhood, ward. */
  district?: string | undefined;
  city?: string | undefined;
  /** State, province or county: its code where the format lists them, such as "CA", or its name. */
  region?: string | undefined;
  postalCode?: string | undefined;
  /** Two letters: "DE". */
  country: string;
}

/** Each part has one autocomplete token of HTML, so a browser can fill in a form made of them. */
export type AddressField = keyof Address;

export interface AddressRegion {
  /** What an address holds: "CA". */
  code: string;
  /** The name in English. */
  name: string;
  /** The name in the country's own writing, where addresses are printed in it. */
  localName?: string | undefined;
}

export interface AddressFormat {
  /** The parts on each line, in order. The country isn't among them: it comes last. */
  lines: readonly (readonly AddressField[])[];
  /**
   * What is written before a part: ", " between a city and its state, "〒" before a postcode that
   * begins its line. A space stands between the others.
   */
  before: Readonly<Partial<Record<AddressField, string>>>;
  /** What the mail can't do without, beside a name and the country. */
  required: readonly AddressField[];
  /** What each part is called there, in English. */
  labels: Readonly<Record<AddressField, string>>;
  /** What postcodes look like. For a question, never to refuse one: people know their own address. */
  postalPattern?: RegExp | undefined;
  postalExample?: string | undefined;
  /** All the regions, where the mail needs one. */
  regions?: readonly AddressRegion[] | undefined;
  /** Whether an address shows a region's name or its code. Default "code". */
  regionAs?: "code" | "name" | undefined;
}

export interface AddressLinesOptions {
  /** The country it is sent from, whose own name is left out. */
  from?: string | undefined;
  /** Puts everything on one line, with commas. Default `false`. */
  single?: boolean | undefined;
  /** The language of the country's name. */
  locale?: Intl.LocalesArgument | undefined;
  /** A format of your own instead of the country's. */
  format?: AddressFormat | undefined;
}

const fields: Readonly<Record<string, readonly AddressField[]>> = {
  N: ["name"],
  O: ["company"],
  A: ["line1", "line2", "line3"],
  D: ["district"],
  C: ["city"],
  R: ["region"],
  P: ["postalCode"],
};

const labels: Readonly<Record<AddressField, string>> = {
  name: "Full name",
  company: "Company",
  line1: "Address",
  line2: "Address line 2",
  line3: "Address line 3",
  district: "District",
  city: "City",
  region: "Region",
  postalCode: "Postal code",
  country: "Country",
};

interface Row {
  /** Name, Organisation, Address lines, District, City, Region, Postcode. "|" ends a line. */
  lines: string;
  /** The parts required beside the first line and the city. */
  needs?: string | undefined;
  /** The order in Latin letters, where people write their own script the other way round. */
  latin?: string | undefined;
  postcode?: readonly [pattern: string, example: string] | undefined;
  labels?: Partial<Record<AddressField, string>> | undefined;
  regions?: string | undefined;
  regionAs?: "name" | undefined;
}

const postcode = { postalCode: "Postcode" };
const suburb = { district: "Suburb", ...postcode };

/** What the postal operators ask for, for the countries most shops send to. */
const rows: Readonly<Record<string, Row>> = {
  AE: { lines: "N|O|A|D|C, R", labels: { region: "Emirate" } },
  AR: {
    lines: "N|O|A|P C|R",
    needs: "P",
    postcode: ["[A-Z]?\\d{4}([A-Z]{3})?", "C1064AAB"],
    labels: { region: "Province" },
  },
  AT: { lines: "O|N|A|P C", needs: "P", postcode: ["\\d{4}", "1010"], labels: postcode },
  AU: {
    lines: "O|N|A|C R P",
    needs: "RP",
    postcode: ["\\d{4}", "2000"],
    labels: { city: "Suburb", region: "State", ...postcode },
    regions:
      "ACT Australian Capital Territory|NSW New South Wales|NT Northern Territory|QLD Queensland|SA South Australia|TAS Tasmania|VIC Victoria|WA Western Australia",
  },
  BE: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{4}", "1000"] },
  BG: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{4}", "1000"] },
  BR: {
    lines: "O|N|A|D|C - R|P",
    needs: "RP",
    postcode: ["\\d{5}-?\\d{3}", "01310-100"],
    labels: { district: "Neighbourhood", region: "State", postalCode: "Postal code (CEP)" },
    regions:
      "AC Acre|AL Alagoas|AP Amapá|AM Amazonas|BA Bahia|CE Ceará|DF Distrito Federal|ES Espírito Santo|GO Goiás|MA Maranhão|MT Mato Grosso|MS Mato Grosso do Sul|MG Minas Gerais|PA Pará|PB Paraíba|PR Paraná|PE Pernambuco|PI Piauí|RJ Rio de Janeiro|RN Rio Grande do Norte|RS Rio Grande do Sul|RO Rondônia|RR Roraima|SC Santa Catarina|SP São Paulo|SE Sergipe|TO Tocantins",
  },
  CA: {
    lines: "N|O|A|C R P",
    needs: "RP",
    postcode: ["[A-Z]\\d[A-Z][ -]?\\d[A-Z]\\d", "K1A 0B1"],
    labels: { region: "Province or territory" },
    regions:
      "AB Alberta|BC British Columbia|MB Manitoba|NB New Brunswick|NL Newfoundland and Labrador|NT Northwest Territories|NS Nova Scotia|NU Nunavut|ON Ontario|PE Prince Edward Island|QC Quebec|SK Saskatchewan|YT Yukon",
  },
  CH: { lines: "O|N|A|P C", needs: "P", postcode: ["\\d{4}", "8001"], labels: postcode },
  CL: { lines: "N|O|A|P C|R", postcode: ["\\d{3}-?\\d{4}", "8320000"], labels: { city: "Comuna" } },
  CN: {
    lines: "P|RCD|A|O|N",
    latin: "N|O|A|D|C|R, P",
    postcode: ["\\d{6}", "100000"],
    labels: { region: "Province" },
  },
  CY: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{4}", "1010"] },
  CZ: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{3} ?\\d{2}", "110 00"] },
  DE: { lines: "O|N|A|P C", needs: "P", postcode: ["\\d{5}", "10115"], labels: postcode },
  DK: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{4}", "1050"], labels: postcode },
  EE: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{5}", "10111"] },
  ES: {
    lines: "N|O|A|P C|R",
    needs: "RP",
    postcode: ["\\d{5}", "28013"],
    labels: { region: "Province", ...postcode },
    regionAs: "name",
    regions:
      "C A Coruña|VI Álava|AB Albacete|A Alicante|AL Almería|O Asturias|AV Ávila|BA Badajoz|PM Balearic Islands|B Barcelona|BI Biscay|BU Burgos|CC Cáceres|CA Cádiz|S Cantabria|CS Castellón|CE Ceuta|CR Ciudad Real|CO Córdoba|CU Cuenca|SS Gipuzkoa|GI Girona|GR Granada|GU Guadalajara|H Huelva|HU Huesca|J Jaén|LO La Rioja|GC Las Palmas|LE León|L Lleida|LU Lugo|M Madrid|MA Málaga|ML Melilla|MU Murcia|NA Navarre|OR Ourense|P Palencia|PO Pontevedra|SA Salamanca|TF Santa Cruz de Tenerife|SG Segovia|SE Seville|SO Soria|T Tarragona|TE Teruel|TO Toledo|V Valencia|VA Valladolid|ZA Zamora|Z Zaragoza",
  },
  FI: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{5}", "00100"] },
  FR: { lines: "O|N|A|P C", needs: "P", postcode: ["\\d{5}", "75001"], labels: postcode },
  GB: {
    lines: "N|O|A|D|C|P",
    needs: "P",
    postcode: ["GIR ?0AA|[A-Z]{1,2}\\d[A-Z\\d]? ?\\d[A-Z]{2}", "EC1A 1BB"],
    labels: { district: "Locality", city: "Town or city", ...postcode },
  },
  GR: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{3} ?\\d{2}", "105 57"] },
  HK: {
    lines: "CD|A|O|N",
    latin: "N|O|A|D|C",
    labels: { city: "Area" },
  },
  HR: { lines: "N|O|A|P C", needs: "P", postcode: ["(HR-?)?\\d{5}", "10000"] },
  HU: { lines: "N|O|C|A|P", needs: "P", postcode: ["\\d{4}", "1051"] },
  ID: { lines: "N|O|A|D|C|R P", postcode: ["\\d{5}", "10110"], labels: { region: "Province" } },
  IE: {
    lines: "N|O|A|D|C|R|P",
    postcode: ["([A-Z]\\d{2}|D6W) ?[A-Z\\d]{4}", "D02 X285"],
    labels: { district: "Townland", city: "Town or city", region: "County", postalCode: "Eircode" },
  },
  IL: { lines: "N|O|A|C P", postcode: ["\\d{5}(\\d{2})?", "9414201"] },
  IN: {
    lines: "N|O|A|D|C P|R",
    needs: "RP",
    postcode: ["\\d{3} ?\\d{3}", "110001"],
    labels: { district: "Locality", region: "State", postalCode: "PIN code" },
    regionAs: "name",
    regions:
      "AN Andaman and Nicobar Islands|AP Andhra Pradesh|AR Arunachal Pradesh|AS Assam|BR Bihar|CH Chandigarh|CG Chhattisgarh|DH Dadra and Nagar Haveli and Daman and Diu|DL Delhi|GA Goa|GJ Gujarat|HR Haryana|HP Himachal Pradesh|JK Jammu and Kashmir|JH Jharkhand|KA Karnataka|KL Kerala|LA Ladakh|LD Lakshadweep|MP Madhya Pradesh|MH Maharashtra|MN Manipur|ML Meghalaya|MZ Mizoram|NL Nagaland|OD Odisha|PY Puducherry|PB Punjab|RJ Rajasthan|SK Sikkim|TN Tamil Nadu|TS Telangana|TR Tripura|UP Uttar Pradesh|UK Uttarakhand|WB West Bengal",
  },
  IS: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{3}", "101"] },
  IT: {
    lines: "N|O|A|P C R",
    needs: "RP",
    postcode: ["\\d{5}", "00184"],
    labels: { region: "Province", postalCode: "Postcode (CAP)" },
    regions:
      "AG Agrigento|AL Alessandria|AN Ancona|AO Aosta|AR Arezzo|AP Ascoli Piceno|AT Asti|AV Avellino|BA Bari|BT Barletta-Andria-Trani|BL Belluno|BN Benevento|BG Bergamo|BI Biella|BO Bologna|BZ Bolzano|BS Brescia|BR Brindisi|CA Cagliari|CL Caltanissetta|CB Campobasso|CE Caserta|CT Catania|CZ Catanzaro|CH Chieti|CO Como|CS Cosenza|CR Cremona|KR Crotone|CN Cuneo|EN Enna|FM Fermo|FE Ferrara|FI Florence|FG Foggia|FC Forlì-Cesena|FR Frosinone|GE Genoa|GO Gorizia|GR Grosseto|IM Imperia|IS Isernia|SP La Spezia|AQ L'Aquila|LT Latina|LE Lecce|LC Lecco|LI Livorno|LO Lodi|LU Lucca|MC Macerata|MN Mantua|MS Massa-Carrara|MT Matera|ME Messina|MI Milan|MO Modena|MB Monza and Brianza|NA Naples|NO Novara|NU Nuoro|OR Oristano|PD Padua|PA Palermo|PR Parma|PV Pavia|PG Perugia|PU Pesaro and Urbino|PE Pescara|PC Piacenza|PI Pisa|PT Pistoia|PN Pordenone|PZ Potenza|PO Prato|RG Ragusa|RA Ravenna|RC Reggio Calabria|RE Reggio Emilia|RI Rieti|RN Rimini|RM Rome|RO Rovigo|SA Salerno|SS Sassari|SV Savona|SI Siena|SO Sondrio|SU South Sardinia|SR Syracuse|TA Taranto|TE Teramo|TR Terni|TP Trapani|TN Trento|TV Treviso|TS Trieste|TO Turin|UD Udine|VA Varese|VE Venice|VB Verbano-Cusio-Ossola|VC Vercelli|VR Verona|VV Vibo Valentia|VI Vicenza|VT Viterbo",
  },
  JP: {
    lines: "〒P|RCD|A|O|N",
    latin: "N|O|A|D|C, R P",
    needs: "RP",
    postcode: ["\\d{3}-?\\d{4}", "100-0001"],
    labels: { district: "Town", city: "City or ward", region: "Prefecture" },
    regionAs: "name",
    regions:
      "01 Hokkaido=北海道|02 Aomori=青森県|03 Iwate=岩手県|04 Miyagi=宮城県|05 Akita=秋田県|06 Yamagata=山形県|07 Fukushima=福島県|08 Ibaraki=茨城県|09 Tochigi=栃木県|10 Gunma=群馬県|11 Saitama=埼玉県|12 Chiba=千葉県|13 Tokyo=東京都|14 Kanagawa=神奈川県|15 Niigata=新潟県|16 Toyama=富山県|17 Ishikawa=石川県|18 Fukui=福井県|19 Yamanashi=山梨県|20 Nagano=長野県|21 Gifu=岐阜県|22 Shizuoka=静岡県|23 Aichi=愛知県|24 Mie=三重県|25 Shiga=滋賀県|26 Kyoto=京都府|27 Osaka=大阪府|28 Hyogo=兵庫県|29 Nara=奈良県|30 Wakayama=和歌山県|31 Tottori=鳥取県|32 Shimane=島根県|33 Okayama=岡山県|34 Hiroshima=広島県|35 Yamaguchi=山口県|36 Tokushima=徳島県|37 Kagawa=香川県|38 Ehime=愛媛県|39 Kochi=高知県|40 Fukuoka=福岡県|41 Saga=佐賀県|42 Nagasaki=長崎県|43 Kumamoto=熊本県|44 Oita=大分県|45 Miyazaki=宮崎県|46 Kagoshima=鹿児島県|47 Okinawa=沖縄県",
  },
  KR: {
    lines: "R C D|A|O|N|P",
    latin: "N|O|A|D|C|R P",
    needs: "P",
    postcode: ["\\d{5}", "03187"],
    labels: { city: "City or district", district: "Neighbourhood", region: "Province" },
  },
  LI: { lines: "O|N|A|P C", needs: "P", postcode: ["\\d{4}", "9490"], labels: postcode },
  LT: { lines: "N|O|A|P C", needs: "P", postcode: ["(LT-?)?\\d{5}", "LT-01100"] },
  LU: { lines: "N|O|A|P C", needs: "P", postcode: ["(L-?)?\\d{4}", "L-1611"] },
  LV: { lines: "N|O|A|C, P", needs: "P", postcode: ["(LV-?)?\\d{4}", "LV-1050"] },
  MT: {
    lines: "N|O|A|C|P",
    needs: "P",
    postcode: ["[A-Z]{3} ?\\d{4}", "VLT 1117"],
    labels: postcode,
  },
  MX: {
    lines: "N|O|A|D|P C, R",
    needs: "RP",
    postcode: ["\\d{5}", "06000"],
    labels: { district: "Neighbourhood", region: "State" },
    regionAs: "name",
    regions:
      "AGU Aguascalientes|BCN Baja California|BCS Baja California Sur|CAM Campeche|CHP Chiapas|CHH Chihuahua|CMX Ciudad de México|COA Coahuila|COL Colima|DUR Durango|MEX Estado de México|GUA Guanajuato|GRO Guerrero|HID Hidalgo|JAL Jalisco|MIC Michoacán|MOR Morelos|NAY Nayarit|NLE Nuevo León|OAX Oaxaca|PUE Puebla|QUE Querétaro|ROO Quintana Roo|SLP San Luis Potosí|SIN Sinaloa|SON Sonora|TAB Tabasco|TAM Tamaulipas|TLA Tlaxcala|VER Veracruz|YUC Yucatán|ZAC Zacatecas",
  },
  MY: {
    lines: "N|O|A|D|P C|R",
    needs: "P",
    postcode: ["\\d{5}", "50050"],
    labels: { region: "State", ...postcode },
  },
  NL: {
    lines: "N|O|A|P C",
    needs: "P",
    postcode: ["\\d{4} ?[A-Z]{2}", "1012 JS"],
    labels: postcode,
  },
  NO: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{4}", "0150"], labels: postcode },
  NZ: {
    lines: "N|O|A|D|C P",
    needs: "P",
    postcode: ["\\d{4}", "6011"],
    labels: { city: "Town or city", ...suburb },
  },
  PH: {
    lines: "N|O|A|D|P C|R",
    postcode: ["\\d{4}", "1000"],
    labels: { district: "Barangay", region: "Province", postalCode: "ZIP code" },
  },
  PL: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{2}-?\\d{3}", "00-001"], labels: postcode },
  PT: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{4}-?\\d{3}", "1100-148"] },
  RO: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{6}", "010011"] },
  SA: { lines: "N|O|A|D|C P", postcode: ["\\d{5}(-?\\d{4})?", "11564"] },
  SE: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{3} ?\\d{2}", "111 20"], labels: postcode },
  SG: { lines: "N|O|A|Singapore P", needs: "P", postcode: ["\\d{6}", "018956"] },
  SI: { lines: "N|O|A|P C", needs: "P", postcode: ["(SI-?)?\\d{4}", "1000"] },
  SK: { lines: "N|O|A|P C", needs: "P", postcode: ["\\d{3} ?\\d{2}", "811 01"] },
  TH: {
    lines: "N|O|A|D C|R P",
    needs: "P",
    postcode: ["\\d{5}", "10200"],
    labels: { district: "Subdistrict", city: "District", region: "Province" },
  },
  TR: {
    lines: "N|O|A|D|P C/R",
    needs: "P",
    postcode: ["\\d{5}", "34110"],
    labels: { district: "Neighbourhood", city: "District", region: "Province" },
  },
  TW: {
    lines: "P|CD|A|O|N",
    latin: "N|O|A|D, C P",
    postcode: ["\\d{3}(-?\\d{2,3})?", "100"],
    labels: { city: "City or county" },
  },
  US: {
    lines: "N|O|A|C, R P",
    needs: "RP",
    postcode: ["\\d{5}(-\\d{4})?", "20500"],
    labels: { region: "State", postalCode: "ZIP code" },
    regions:
      "AL Alabama|AK Alaska|AS American Samoa|AZ Arizona|AR Arkansas|AA Armed Forces Americas|AE Armed Forces Europe|AP Armed Forces Pacific|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|GU Guam|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|MP Northern Mariana Islands|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|PR Puerto Rico|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|VI U.S. Virgin Islands|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming",
  },
  VN: {
    lines: "N|O|A|D|C|R P",
    postcode: ["\\d{5}\\d?", "100000"],
    labels: { region: "Province" },
  },
  ZA: { lines: "N|O|A|D|C|P", needs: "P", postcode: ["\\d{4}", "8001"], labels: suburb },
};

/** For every other country: it asks for all there may be, and insists on very little. */
const general: Row = { lines: "N|O|A|D|C, R P" };

function toLines(template: string): Pick<AddressFormat, "lines" | "before"> {
  const before: Partial<Record<AddressField, string>> = {};
  const lines = template.split("|").flatMap((line) => {
    if (line === "A") return (fields.A ?? []).map((field) => [field]);
    // A capital of the table alone is a part; "Singapore" and a comma are text.
    return [
      [...line.matchAll(/([^NOADCRP]*)([NOADCRP])/g)].flatMap(([, text = "", letter = ""], at) => {
        const [field] = fields[letter] ?? [];
        if (field && text !== (at === 0 ? "" : " ")) before[field] = text;
        return field ? [field] : [];
      }),
    ];
  });
  return { lines, before };
}

const toRegions = (list: string): AddressRegion[] =>
  list.split("|").map((region) => {
    const [, code = "", name = "", localName] = /^(\S+) ([^=]+)=?(.+)?$/.exec(region) ?? [];
    return localName ? { code, name, localName } : { code, name };
  });

const countryCode = (country: string) => country.trim().toUpperCase();

// A list of a hundred addresses asks for the same few.
const formats = new Map<string, AddressFormat>();

/**
 * How addresses are written in a country: the order of the parts, those the mail needs, and what they
 * are called. A code that isn't in the table gets a general format. `writing: "latin"` gives the order
 * for Latin letters in countries whose own script goes from the large to the small, such as Japan.
 */
export function addressFormat(
  country: string,
  writing: "local" | "latin" = "local",
): AddressFormat {
  const code = countryCode(country);
  const row = Object.hasOwn(rows, code) ? (rows[code] as Row) : general;
  const key = `${row === general ? "" : code} ${writing}`;
  const known = formats.get(key);
  if (known) return known;
  const lines = toLines((writing === "latin" && row.latin) || row.lines);
  const shown = lines.lines.flat();
  const format: AddressFormat = {
    ...lines,
    required: (["line1", "city", "region", "postalCode"] as const).filter((field) => {
      if (field === "region") return row.needs?.includes("R");
      if (field === "postalCode") return row.needs?.includes("P");
      return shown.includes(field);
    }),
    labels: { ...labels, ...row.labels },
    postalPattern: row.postcode && new RegExp(`^(?:${row.postcode[0]})$`, "i"),
    postalExample: row.postcode?.[1],
    regions: row.regions === undefined ? undefined : toRegions(row.regions),
    regionAs: row.regionAs,
  };
  formats.set(key, format);
  return format;
}

const eastAsian = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Without spaces to spare. A line break in a part, which some shops send, stays one. */
const tidy = (text: string | undefined) =>
  (text ?? "")
    .split(/[\r\n]+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

/**
 * An address the way its country writes it, line by line, with the country last. Parts that are
 * missing leave nothing behind, and a part that the country's mail has no use for is left out.
 */
export function addressLines(address: Address, options: AddressLinesOptions = {}): string[] {
  const { from, single = false, locale } = options;
  const country = countryCode(address.country ?? "");
  const written = [address.line1, address.city, address.district, address.region].join("");
  const local = eastAsian.test(written);
  const format = options.format ?? addressFormat(country, local ? "local" : "latin");

  const parts: Partial<Record<AddressField, string>> = {};
  for (const field of format.lines.flat()) parts[field] = tidy(address[field]);
  if (parts.region) {
    const typed = parts.region.toLowerCase();
    const region = format.regions?.find((one) =>
      [one.code, one.name, one.localName].some((text) => text?.toLowerCase() === typed),
    );
    if (region) {
      const name = (local && region.localName) || region.name;
      parts.region = format.regionAs === "name" ? name : region.code;
    }
    // "Madrid" once: the province has the city's name.
    if (parts.region.toLowerCase() === parts.city?.toLowerCase()) parts.region = "";
  }

  const lines = format.lines.map((line) => {
    let text = "";
    for (const field of line) {
      const part = parts[field];
      if (!part) continue;
      const before = format.before[field];
      text += text ? (before ?? " ") : field === line[0] ? (before ?? "") : "";
      text += part;
    }
    return text;
  });
  if (country && country !== countryCode(from ?? "")) lines.push(countryName(country, locale));
  const filled = lines.flatMap((line) => line.split("\n")).filter(Boolean);
  if (!single || filled.length === 0) return filled;
  const arabic = /\p{Script=Arabic}/u.test(written);
  return [filled.join(arabic ? "، " : ", ")];
}
