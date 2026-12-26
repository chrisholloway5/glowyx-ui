/** From 0, which is guessed at once, to 4, which nobody guesses. */
export type PasswordScore = 0 | 1 | 2 | 3 | 4;

/** What makes a password easier to guess than its length says, or `"short"`. */
export type PasswordWeakness =
  "short" | "common" | "personal" | "repeat" | "sequence" | "keyboard" | "date";

export interface PasswordEstimate {
  score: PasswordScore;
  /** What would make it better, in one short sentence. */
  advice?: string | undefined;
  /** Why it isn't better: for a sentence of your own, or in another language. */
  weakness?: PasswordWeakness | undefined;
}

/** Judges a password. `context` holds words that others know about its owner. */
export type PasswordEstimator = (
  password: string,
  context: readonly string[],
) => PasswordEstimate | Promise<PasswordEstimate>;

/** A demand of a policy. */
export interface PasswordStrengthRule {
  id: string;
  /** What is demanded, such as "A digit". */
  label: string;
  test: (password: string) => boolean;
}

/** What a password has to be. Pass the same to `PasswordStrength` and to `passwordRule`. */
export interface PasswordPolicy {
  /** Words that make a password weak: the name of its owner, their address, your product. */
  context?: readonly string[] | undefined;
  /** The fewest characters. Default 15, or 8 with `mfa`. */
  minLength?: number | undefined;
  /** Whether a second factor is asked for as well, so that 8 characters do. Default `false`. */
  mfa?: boolean | undefined;
  /** Demands beside the length, if somebody makes you have them. */
  rules?: readonly PasswordStrengthRule[] | undefined;
  /** Judges the password in place of `estimatePassword`. It may answer later. */
  estimate?: PasswordEstimator | undefined;
}

export interface PasswordRuleOptions extends PasswordPolicy {
  /** The messages, for another language. */
  messages?:
    | {
        /** Default "Make it at least 15 characters long." */
        length?: ((minLength: number) => string) | undefined;
        /** Default "Still missing: A digit". */
        rule?: ((rule: PasswordStrengthRule) => string) | undefined;
        /** Default "This password is easy to guess." The estimate holds an advice too. */
        weak?: ((estimate: PasswordEstimate) => string) | undefined;
      }
    | undefined;
}

const advice: Record<PasswordWeakness, string> = {
  short: "Add another word or two.",
  common: "Choose a few rarer words.",
  personal: "Leave out names that others know.",
  repeat: "Repeating it doesn't help.",
  sequence: "Leave out rows such as abc.",
  keyboard: "Leave out keys in a row.",
  date: "Leave out years and dates.",
};

/** What people take most often, in several languages: what is tried first stands first. */
const common =
  "password passwort motdepasse contrasena senha parola haslo wachtwoord heslo sifre administrator admin root user guest login logon letmein welcome willkommen bienvenue access master secret private changeme default temp test demo hello hallo hola bonjour ciao salut iloveyou loveyou lovely lover love teamo tequiero jetaime amore amor schatz sweetheart sweet honey sugar princess prince queen king angel baby dragon monkey tiger lion eagle falcon wolf panda bear horse dolphin kitten kitty puppy butterfly spider snake shark chicken turtle bunny football fussball futbol baseball basketball soccer hockey tennis golf player winner champion sunshine summer winter spring autumn sommer herbst soleil estrella flower rainbow diamond crystal silver golden purple orange yellow black white blue green pink superman batman starwars matrix ninja pirate wizard warrior hunter killer ranger knight shadow phoenix thunder lightning storm fire computer internet hacker server system freedom forever whatever nothing trustno jesus christ heaven blessed cookie chocolate cheese banana pepper ginger coffee pizza money dollar lucky magic music guitar happy smile friend family mother daddy mommy school college student teacher charlie michael jordan jessica ashley daniel thomas robert andrew joshua matthew anthony george william jennifer michelle nicole amanda hannah maria martin david peter sarah laura andrea sandra carlos antonio alexander monday friday january october december london paris berlin america star moon ocean beach garden".split(
    " ",
  );

/** The rows of the keyboards, and the ways up and down between them. */
const keys =
  "qwertyuiopasdfghjklzxcvbnm qwertzuiopasdfghjklyxcvbnm azertyuiopqsdfghjklmwxcvbn 1234567890 1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik9ol0p 1q2w3e4r5t6y7u8i9o0p q1w2e3r4t5y6u7i8o9p0 ";
const rows = keys + [...keys].reverse().join("");

const day = "(?:0?[1-9]|[12]\\d|3[01])";
const month = "(?:0?[1-9]|1[0-2])";
const year = "(?:19|20)\\d\\d";
const dates: [RegExp, cost: number][] = [
  [new RegExp(year, "y"), 2],
  [new RegExp(`${day}([-./ ]?)${month}\\1(?:${year}|\\d\\d)`, "y"), 4.5],
  [new RegExp(`${month}([-./ ]?)${day}\\1(?:${year}|\\d\\d)`, "y"), 4.5],
  [new RegExp(`${year}([-./ ]?)${month}\\1${day}`, "y"), 4.5],
];

/** What stands for a letter in "p4$$w0rd". A 1 is an i or an l. */
const alike: Record<string, string> = {
  0: "o",
  3: "e",
  4: "a",
  5: "s",
  7: "t",
  8: "b",
  9: "g",
  "@": "a",
  $: "s",
  "+": "t",
};

/** One small letter without its accent for each character, so that places in both texts are the same. */
const plain = (char: string) => char.toLowerCase().normalize("NFD").charAt(0);

/** A stretch that is guessed as a whole. All costs are the number of digits of the guesses it takes. */
interface Piece {
  start: number;
  end: number;
  cost: number;
  weakness: PasswordWeakness;
}

/** What each character costs somebody who knows how people write, but no word of it. */
function costsOf(chars: readonly string[], text: string): number[] {
  const costs = chars.map((char, i): number => {
    if (/\d/.test(char)) return 1;
    if (/\p{Script=Han}|\p{Script=Hangul}/u.test(char)) return 2;
    // The same sign again, or a space between two words.
    if (char === chars[i - 1] || /[\s\-_.,']/.test(char)) return 0.3;
    // "!" at the end is what everybody adds.
    return i === chars.length - 1 ? 0.5 : 1.5;
  });
  const kinds = chars.map((char) =>
    /\p{Script=Han}|\p{Script=Hangul}|\P{L}/u.test(char) ? " " : /\p{Lu}/u.test(char) ? "A" : "a",
  );
  for (const { 0: run, index: start } of kinds.join("").matchAll(/A?a+|A+/g)) {
    const letters = text.slice(start, start + run.length);
    const around = `${chars[start - 1]}${chars[start + run.length]}`;
    // Consonants alone, or two letters beside a digit, are no word but chance.
    const isChance = run.length > 2 ? !/[aeiouy]|[^a-z]/.test(letters) : /\d/.test(around);
    // From the sixth letter on, one can guess how a word ends.
    for (let i = 0; i < run.length; i++) costs[start + i] = isChance ? 1.3 : i < 5 ? 0.7 : 0.35;
  }
  return costs;
}

/** All that somebody would try before going through every letter. */
function piecesOf(chars: readonly string[], text: string, context: readonly string[]): Piece[] {
  const pieces: Piece[] = [];
  const add = (start: number, length: number, cost: number, weakness: PasswordWeakness) =>
    pieces.push({ start, end: start + length, cost, weakness });

  const read = (one: string) =>
    text.replace(/[^a-z]/g, (sign) => (/[1!|]/.test(sign) ? one : (alike[sign] ?? sign)));
  const readings = new Set([text, read("l"), read("i")]);
  const find = (word: string, cost: number, weakness: PasswordWeakness) => {
    for (const reading of readings) {
      for (let at = reading.indexOf(word); at >= 0; at = reading.indexOf(word, at + 1)) {
        const own = chars.slice(at, at + word.length);
        const isDisguised = reading !== text && text.slice(at, at + word.length) !== word;
        const hasCapital = own.some((char) => /\p{Lu}/u.test(char));
        add(at, word.length, cost + (isDisguised ? 0.3 : 0) + (hasCapital ? 0.3 : 0), weakness);
      }
    }
  };
  common.forEach((word, i) => {
    find(word, 1 + Math.log10(1 + i / 8), "common");
  });
  for (const part of context.join(" ").split(/[^\p{L}\p{M}\p{N}]+/u)) {
    const word = [...part.normalize("NFC")].map(plain).join("");
    if (word.length > 2) find(word, 0.5, "personal");
  }

  const again = /([\s\S]+?)\1+/y;
  for (let start = 0; start < text.length; start++) {
    again.lastIndex = start;
    const [all = "", once = ""] = again.exec(text) ?? [];
    // What comes again costs no more than saying how often.
    if (all.length > 2) {
      const times = all.length / once.length;
      add(start + once.length, all.length - once.length, Math.log10(times), "repeat");
    }
    for (const [date, cost] of dates) {
      date.lastIndex = start;
      const found = date.exec(text)?.[0];
      if (found) add(start, found.length, cost, "date");
    }
    let length = 0;
    while (start + length < text.length && rows.includes(text.slice(start, start + length + 1))) {
      length++;
    }
    if (length > 3) add(start, length, 2, "keyboard");
    // "abc", and the two rows in "a1b2c3".
    for (const step of [1, 2]) {
      const stride = (at: number) => text.charCodeAt(at + step) - text.charCodeAt(at);
      const by = stride(start);
      if (Math.abs(by) !== 1) continue;
      let end = start + step;
      while (stride(end - step + 1) === by) end++;
      const size = end - start + 1;
      if (size >= step * 3) add(start, size, step + Math.log10(size) / 2, "sequence");
    }
  }
  return pieces;
}

/**
 * Tells how hard a password is to guess, from what people do: common words, what `context` knows of
 * them, repeats, rows of letters or keys, and dates. It knows some 200 words. A dictionary knows more,
 * and only a list of leaked passwords knows whether this one is on it.
 */
export function estimatePassword(
  password: string,
  context: readonly string[] = [],
): PasswordEstimate {
  // What comes after these could only make a strong one stronger.
  const chars = [...password.normalize("NFC").slice(0, 200)].slice(0, 100);
  const text = chars.map(plain).join("");
  const costs = costsOf(chars, text);
  const pieces = piecesOf(chars, text, context);

  // The cheapest way to each place in it, and the piece that leads there.
  const best = [0];
  const last: (Piece | undefined)[] = [undefined];
  for (let end = 1; end <= chars.length; end++) {
    best[end] = (best[end - 1] as number) + (costs[end - 1] as number);
    for (const piece of pieces) {
      if (piece.end !== end) continue;
      const cost = (best[piece.start] as number) + piece.cost;
      if (cost >= (best[end] as number)) continue;
      best[end] = cost;
      last[end] = piece;
    }
  }
  const digits = best[chars.length] as number;
  const score = [3, 6, 8, 10].filter((limit) => digits >= limit).length as PasswordScore;
  if (score === 4) return { score };

  /** How much of it each weakness takes up. */
  const share = new Map<PasswordWeakness, number>();
  for (let end = chars.length; end > 0; ) {
    const piece = last[end];
    if (piece) {
      const { weakness, start } = piece;
      share.set(weakness, (share.get(weakness) ?? 0) + end - start);
    }
    end = piece ? piece.start : end - 1;
  }
  // Of two that are as long, the first in the password: the one after it may only repeat it.
  const [weakness = "short"] = [...share].reverse().sort((a, b) => b[1] - a[1])[0] ?? [];
  return { score, weakness, advice: advice[weakness] };
}

/** The fewest characters that a policy asks for. */
export const minLengthOf = ({ mfa, minLength = mfa ? 8 : 15 }: PasswordPolicy) => minLength;

/** How many characters people would count, more or less: a letter with its accent is one. */
export const lengthOf = (password: string) => [...password.normalize("NFC")].length;

/**
 * Makes a function for a Field's `validate`, or for your server, that returns what is wrong with a
 * password or `null`. An empty one is a matter for `required`. With an `estimate` that answers later,
 * it returns a promise.
 */
export function passwordRule(
  minScore?: PasswordScore,
  options?: PasswordRuleOptions & { estimate?: undefined },
): (password: unknown) => string | null;
export function passwordRule(
  minScore: PasswordScore,
  options: PasswordRuleOptions,
): (password: unknown) => string | null | Promise<string | null>;
export function passwordRule(
  minScore: PasswordScore = 2,
  options: PasswordRuleOptions = {},
): (password: unknown) => string | null | Promise<string | null> {
  const { context = [], rules = [], estimate = estimatePassword, messages = {} } = options;
  return (value) => {
    const password = typeof value === "string" ? value : "";
    if (!password) return null;
    const min = minLengthOf(options);
    if (lengthOf(password) < min) {
      return messages.length?.(min) ?? `Make it at least ${min} characters long.`;
    }
    const missing = rules.find(({ test }) => !test(password));
    if (missing) return messages.rule?.(missing) ?? `Still missing: ${missing.label}`;

    const judge = (result: PasswordEstimate) =>
      result.score >= minScore
        ? null
        : (messages.weak?.(result) ?? "This password is easy to guess.");
    const result = estimate(password, context);
    if (!("then" in result)) return judge(result);
    return result.then(judge, () => judge(estimatePassword(password, context)));
  };
}
