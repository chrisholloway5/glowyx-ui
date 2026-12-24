import { type CountryCode, callingCodes } from "./region-data.js";

export interface PhoneNumber {
  /** The number as E.164 writes it, to store and to dial: "+49301234567". */
  value: string;
  /** Whose number it is, or `null` when the number can't tell: +800 belongs to nobody. */
  country: CountryCode | null;
  /** The digits after the calling code, without the 0 that is dialled at home: "301234567". */
  national: string;
  /** Whether the calling code exists and the number has as many digits as numbers there have. */
  isPossible: boolean;
}

/**
 * For each calling code: how many digits its landlines and mobiles have, and what is dialled before
 * them at home, if that is written too. "-" there is a country whose numbers begin with a 0 that
 * belongs to them, as in Italy. What stands after a slash was dialled once, and is still seen.
 * Freephone numbers can be shorter than this.
 */
// The mark lets an app that reads no numbers drop the table.
const plans = /* @__PURE__ */ new Map(
  [
    "1 10 1|7 10 8|20 8-10 0|27 9 0|30 10|31 9 0|32 8-9 0|33 9 0|34 9|36 8-9 06|39 6-11 -|40 9 0",
    "41 9 0|43 4-13 0|44 9-10 0|45 8|46 7-9 0|47 8|48 9|49 5-13 0|51 8-9|52 10-11 /01|53 6-8 0",
    "54 10-11 0|55 10-11 0|56 9|57 10|58 10 0|60 8-10 0|61 9-10 0|62 7-12 0|63 8-10 0|64 8-10 0",
    "65 8|66 8-9 0|81 9-10 0|82 8-10 0|84 9-10 0|86 10-11 0|90 10 0|91 10 0|92 9-10 0|93 9 0|94 9 0",
    "95 7-10 0|98 10 0|211 9 0|212 9 0|213 8-9 0|216 8|218 8-9 0|220 7|221 9|222 8|223 8|224 8-9",
    "225 10 -|226 8|227 8|228 8|229 8-10 -|230 7-8|231 7-9 0|232 8 0|233 9 0|234 8-10 0|235 8|236 8",
    "237 8-9|238 7|239 7|240 9|241 7-8 0|242 9 -|243 7-10 0|244 9|245 7-9|246 7|248 7|249 9 0",
    "250 8-9 0|251 9 0|252 7-9 0|253 8|254 7-10 0|255 9 0|256 9 0|257 8|258 8-9|260 9 0|261 9 0",
    "262 9 0|263 5-10 0|264 8-9 0|265 7-9 0|266 8|267 7-8|268 8|269 7|290 4-5|291 7 0|297 7|298 6",
    "299 6|350 8|351 9|352 4-11|353 7-10 0|354 7|355 7-9 0|356 8|357 8|358 5-12 0|359 7-9 0",
    "370 8 0/8|371 8|372 7-8|373 8 0|374 8 0|375 9 80/0|376 6-9|377 8-9|378 6-10 -|380 9 0",
    "381 7-10 0|382 8-9 0|383 8-9 0|385 8-9 0|386 8 0|387 8-9 0|389 8 0|420 9|421 9 0|423 7-9",
    "500 5|501 7|502 8|503 8|504 8|505 8|506 8|507 7-8|508 6-9 0|509 8|590 9 0|591 8|592 7",
    "593 8-9 0|594 9 0|595 7-9 0|596 9 0|597 6-7|598 8 0|599 7-8|670 7-8|672 5-6|673 7|674 7|675 7-8",
    "676 5-7|677 5-7|678 5-7|679 7|680 7|681 6|682 5|683 4-7|685 5-7|686 5-8 0|687 6|688 5-7|689 6-8",
    "690 4-7|691 7|692 7 1|850 8-10 0|852 8|853 8|855 8-9 0|856 8-10 0|880 8-10 0|886 8-9 0|960 7",
    "961 7-8 0|962 8-9 0|963 8-9 0|964 8-10 0|965 8|966 9 0|967 7-9 0|968 8|970 8-9 0|971 8-9 0",
    "972 8-9 0|973 8|974 8|975 7-8|976 8|977 8-10|992 9 /8|993 8 8|994 9 0|995 9 0|996 9 0",
    "998 9 /8",
  ]
    .join("|")
    .split("|")
    .map((row) => {
      const [code = "", digits = "", prefixes = ""] = row.split(" ");
      const [least, most = least] = digits.split("-").map(Number);
      const [prefix = "", ...older] = prefixes.split("/");
      return [code, { least: least as number, most: most as number, prefix, older }];
    }),
);

/**
 * Countries that share a calling code, by the first digits after it. The first that fits is it. "?"
 * is for numbers that could be of several: the country that was asked for decides then.
 */
const shared: Record<string, readonly (readonly [CountryCode | "?", RegExp])[]> = {
  1: [
    [
      "CA",
      /^(?:204|226|236|249|25[07]|263|289|306|343|354|36[578]|382|403|416|428|43[178]|450|468|474|506|514|519|548|579|58[147]|604|613|639|647|672|683|705|709|742|753|77[78]|78[02]|807|819|825|867|873|879|90[25]|942)/,
    ],
    ["DO", /^8[024]9/],
    ["PR", /^(?:787|939)/],
    ["JM", /^(?:876|658)/],
    ["AG", /^268/],
    ["AI", /^264/],
    ["AS", /^684/],
    ["BB", /^246/],
    ["BM", /^441/],
    ["BS", /^242/],
    ["DM", /^767/],
    ["GD", /^473/],
    ["GU", /^671/],
    ["KN", /^869/],
    ["KY", /^345/],
    ["LC", /^758/],
    ["MP", /^670/],
    ["MS", /^664/],
    ["SX", /^721/],
    ["TC", /^649/],
    ["TT", /^868/],
    ["VC", /^784/],
    ["VG", /^284/],
    ["VI", /^340/],
    // Freephone and the like, for the whole continent.
    ["?", /^(?:[5689]00|5(?:2\d|33|44|66|77|88)|8(?:22|33|44|55|66|77|8\d))/],
    ["US", /^/],
  ],
  7: [
    ["KZ", /^[67]/],
    ["RU", /^/],
  ],
  39: [
    ["VA", /^06698/],
    ["IT", /^/],
  ],
  44: [
    ["GG", /^(?:1481|7781|7839|7911[17])/],
    ["JE", /^(?:1534|7509|7700[378]|7797|7829|7937)/],
    ["IM", /^(?:1624|74576|7524|7624|7924)/],
    ["GB", /^/],
  ],
  47: [
    ["SJ", /^79/],
    ["NO", /^/],
  ],
  61: [
    ["CC", /^89162/],
    ["CX", /^89164/],
    ["AU", /^/],
  ],
  64: [["NZ", /^/]],
  212: [
    ["EH", /^528[89]/],
    ["MA", /^/],
  ],
  262: [
    ["YT", /^(?:269|639)/],
    ["RE", /^/],
  ],
  358: [
    ["AX", /^18/],
    ["FI", /^/],
  ],
  500: [["?", /^/]],
  590: [["?", /^/]],
  599: [
    ["CW", /^9/],
    ["BQ", /^/],
  ],
  672: [
    ["AQ", /^1/],
    ["NF", /^/],
  ],
};

/** The calling code that digits begin with. No code is the beginning of another. */
const codeOf = (digits: string) =>
  [1, 2, 3].map((length) => digits.slice(0, length)).find((code) => plans.has(code));

const ownerOf = /* @__PURE__ */ new Map(
  Object.entries(callingCodes).map(([country, code]) => [code, country as CountryCode]),
);

function countryOf(code: string, national: string, asked: CountryCode | undefined) {
  const found = shared[code]?.find(([, start]) => start.test(national))?.[0];
  if (found && found !== "?") return found;
  if (asked && callingCodes[asked] === code) return asked;
  if (!found) return ownerOf.get(code) ?? null;
  // The largest of those who share it, but for North America, where nobody is.
  return code === "500" ? "FK" : code === "590" ? "GP" : null;
}

const isLength = (code: string, digits: string) => {
  const plan = plans.get(code);
  return plan !== undefined && digits.length >= plan.least && digits.length <= plan.most;
};

/** Takes off what is dialled at home before the number: "030…" in Berlin, "8 916…" in Moscow. */
function withoutPrefix(code: string, digits: string): string {
  const { prefix = "", older = [] } = plans.get(code) ?? {};
  if (prefix === "-") return digits;
  for (const each of [prefix, ...older]) {
    // A 0 is always it. Another digit may as well be the first of the number: the length tells.
    if (each && digits.startsWith(each) && (each[0] === "0" || !isLength(code, digits))) {
      return digits.slice(each.length);
    }
  }
  // Nobody's numbers begin with a 0 but those with a "-". It was a "(0)" too many.
  return prefix === "" ? digits.replace(/^0/, "") : digits;
}

/** What is dialled to leave the country, where it isn't 00. */
const exits: Record<string, RegExp> = { 1: /^011/, 61: /^0011/, 81: /^010/, 7: /^810/ };

/** Arabic, Persian, Thai and other digits as ours. Unicode has each ten from a multiple of 16 on, those of India from 6 after one. */
const plainDigits = (text: string) =>
  text.replace(/\p{Nd}/gu, (digit) => {
    const at = digit.codePointAt(0) as number;
    return String((at - (at >= 0x900 && at < 0xe00 ? 6 : 0)) & 15);
  });

/**
 * Reads a phone number as people write it: with 00 or +, brackets, dots, slashes, a "(0)", the digits
 * of another script, or a tel: link. A number without a calling code is one of `country`.
 *
 * `null` for what isn't one number: letters, an extension, which has no place in the number, or a
 * number without a calling code when no country is given. Whether somebody has the number, only a
 * message to it can tell.
 */
export function parsePhone(text: string, country?: CountryCode | undefined): PhoneNumber | null {
  // Full-width letters and digits become plain ones, and the invisible marks that contacts and
  // chats put around a number go.
  const plain = plainDigits(text.normalize("NFKC").replace(/\p{Cf}/gu, "")).trim();
  const link = /^tel:/i.test(plain);
  const written = link ? plain.slice(4).replace(/%2b/gi, "+").replace(/%20/g, " ") : plain;
  if (
    !/^\+?[\d\s().[\]/\-\u2010-\u2015\u2212\u30fc\u00b7]*$/.test(
      written.replace(/^([\s([]*)\+/, "+"),
    )
  )
    return null;
  const digits = written.replace(/\D/g, "");
  if (!digits) return null;

  const home = country && callingCodes[country];
  const exit = (home && exits[home]?.exec(digits)) ?? /^00/.exec(digits);
  let code: string | undefined;
  let rest: string;
  if (written.includes("+") || exit) {
    rest = written.includes("+") ? digits : digits.slice(exit?.[0].length);
    code = codeOf(rest);
    if (!code) {
      return rest ? { value: `+${rest}`, country: null, national: rest, isPossible: false } : null;
    }
    rest = rest.slice(code.length);
  } else {
    if (!home) return null;
    code = home;
    const own = withoutPrefix(home, digits);
    // "33612345678" is a number with its code whose plus was forgotten, if it is none without.
    const after = digits.startsWith(home) ? withoutPrefix(home, digits.slice(home.length)) : "";
    rest = !isLength(home, own) && isLength(home, after) ? after : digits;
  }

  const national = withoutPrefix(code, rest);
  return {
    value: `+${code}${national}`,
    country: countryOf(code, national, country),
    national,
    isPossible: isLength(code, national),
  };
}

/**
 * Whether a number in the form of `value`, "+49301234567", has a calling code that exists and as many
 * digits as numbers there have. `false` for any other form: read that with `parsePhone` first.
 */
export function isPossiblePhone(value: string): boolean {
  const phone = parsePhone(value);
  return phone?.value === value && phone.isPossible;
}

/**
 * How numbers are grouped, by calling code and first digits. "#" is a digit and "*" the rest, in
 * threes and fours. After "|" stands the form at home, where it isn't the same with the 0 before it.
 */
const patterns: Record<string, readonly (readonly [RegExp, string])[]> = {
  1: [[/^/, "### ### ####|(###) ###-####"]],
  7: [[/^/, "### ### ## ##"]],
  27: [[/^/, "## ### ####"]],
  30: [[/^/, "### ### ####"]],
  31: [
    [/^6/, "# ## ## ## ##"],
    [/^(?:[14578]0|1[35]|2[0346]|3[03568]|4[0356]|5[0358]|7\d)/, "## ### ####"],
    [/^/, "### ### ###"],
  ],
  32: [
    [/^4\d{8}/, "### ## ## ##"],
    [/^[2349]/, "# ### ## ##"],
    [/^/, "## ## ## ##"],
  ],
  33: [[/^/, "# ## ## ## ##"]],
  34: [[/^/, "### ### ###"]],
  36: [
    [/^1/, "# ### ####"],
    [/^/, "## ### *"],
  ],
  39: [
    [/^3/, "### ### ####"],
    [/^0[26]/, "## *"],
    [/^/, "### *"],
  ],
  41: [[/^/, "## ### ## ##"]],
  43: [
    [/^1/, "# *"],
    [/^/, "### *"],
  ],
  44: [
    [/^2/, "## #### ####"],
    [/^(?:1(?:1|\d1)|[389])/, "### ### ####"],
    [/^/, "#### ######"],
  ],
  45: [[/^/, "## ## ## ##"]],
  46: [
    [/^7/, "## ### ## ##"],
    [/^8/, "# *"],
    [/^/, "## *"],
  ],
  47: [
    [/^[489]/, "### ## ###"],
    [/^/, "## ## ## ##"],
  ],
  48: [[/^/, "### ### ###"]],
  49: [
    [/^(?:30|40|69|89)/, "## *"],
    [/^(?:1[5-7]|[2-9]\d1|20\d|21[24]|2[23][48]|3[3-9][05]|906)/, "### *"],
    [/^/, "#### *"],
  ],
  52: [
    [/^(?:33|55|56|81)/, "## #### ####"],
    [/^/, "### ### ####"],
  ],
  55: [
    [/^\d{11}$/, "## #####-####|(##) #####-####"],
    [/^/, "## ####-####|(##) ####-####"],
  ],
  61: [
    [/^1/, "#### ### ###|#### ### ###"],
    [/^4/, "### ### ###"],
    [/^/, "# #### ####"],
  ],
  65: [[/^/, "#### ####"]],
  81: [
    [/^(?:[36]\d{8}$)/, "# #### ####"],
    [/^[5789]0\d{8}$/, "## #### ####"],
    [/^/, "## ### ####"],
  ],
  82: [
    [/^2/, "# *"],
    [/^/, "## *"],
  ],
  86: [
    [/^1[3-9]/, "### #### ####|### #### ####"],
    [/^(?:10|2)/, "## #### ####"],
    [/^/, "### *"],
  ],
  90: [[/^/, "### ### ## ##"]],
  91: [
    [/^[6-9]/, "##### #####|##### #####"],
    [/^/, "## #### ####"],
  ],
  353: [[/^/, "## ### ####"]],
  375: [[/^/, "## ### ## ##|8 0## ### ## ##"]],
  971: [
    [/^5/, "## ### ####"],
    [/^/, "# ### ####"],
  ],
};

/** Groups of three, with groups of four at the end where it doesn't come out even. */
function inGroups(digits: string): string {
  if (digits.length < 5) return digits;
  const threes = digits.length === 5 ? 2 : digits.length - (digits.length % 3) * 4;
  const [start, end] = [digits.slice(0, threes), digits.slice(threes)];
  return [...(start.match(/.{1,3}/g) ?? []), ...(end.match(/.{1,4}/g) ?? [])].join(" ");
}

/** Puts digits into a pattern, or in groups when there are too many or too few of them. */
function fill(pattern: string, digits: string): string {
  const places = pattern.replace(/[^#]/g, "").length;
  if (places > digits.length || (places < digits.length && !pattern.includes("*")))
    return inGroups(digits);
  let at = 0;
  return pattern
    .replace(/#/g, () => digits[at++] as string)
    .replace(/\*/g, () => inGroups(digits.slice(at)))
    .trim();
}

export interface FormatPhoneOptions {
  /** With the calling code, or as people there write it. Default `"international"`. */
  style?: "international" | "national" | undefined;
  /** Where the reader is: with `national`, a number of another country is still written in full. */
  country?: CountryCode | undefined;
}

/**
 * Writes a number in groups, for reading: "+49 30 1234567" or, with `style: "national"`, "030 1234567".
 * The groups are what people there use for the most common calling codes, and threes and fours for the
 * rest. Text that is no number comes back as it is. `parsePhone` reads whatever this writes.
 */
export function formatPhoneNumber(
  value: string,
  { style = "international", country }: FormatPhoneOptions = {},
): string {
  const phone = parsePhone(value, country);
  if (!phone) return value;
  const { national } = phone;
  const code = phone.value.slice(1, phone.value.length - national.length);
  if (!code) return phone.value;
  const [, pattern = "*"] = patterns[code]?.find(([start]) => start.test(national)) ?? [];
  const [abroad = "*", athome] = pattern.split("|");
  const international = fill(abroad, national);
  if (style === "international" || (country && callingCodes[country] !== code)) {
    return `+${code} ${international}`.trim();
  }
  if (athome) return fill(athome, national);
  const { prefix = "" } = plans.get(code) ?? {};
  // "030 1234567", but "8 912 345 67 89" and "06 1 234 5678".
  return (prefix === "-" ? "" : prefix === "0" || !prefix ? prefix : `${prefix} `) + international;
}
