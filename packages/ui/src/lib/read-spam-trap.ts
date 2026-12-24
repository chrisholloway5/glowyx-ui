/** What a form with a SpamTrap says about its sender. */
export interface SpamVerdict {
  /** `"suspect"` is a guess: ask for a confirmation or look at the message, but don't throw it away. */
  verdict: "human" | "suspect";
  /**
   * `"filled"`: something stands in a field that people don't see. `"too-fast"`: it was sent sooner
   * after the first key or press than people do. `"no-script"`: nobody knows how long it took, which
   * alone is no reason for doubt.
   */
  reasons: ("filled" | "too-fast" | "no-script")[];
}

export interface ReadSpamTrapOptions {
  /** The `name` of the SpamTrap. Default `"more_details_2"`. */
  name?: string | undefined;
  /** How many seconds people need at least, from their first key or press. 0 leaves the time out. Default 3. */
  minSeconds?: number | undefined;
}

/**
 * The trap's name when the form gives none. No rule of the browsers' autofill matches it: they go by
 * names such as "company", "email2" or "url", and would fill in the trap for a person.
 */
export const SPAM_TRAP_NAME = "more_details_2";

/** The field beside the trap: the milliseconds from the first key or press in the form to its sending. */
export const spamTrapTimeName = (name: string) => `${name}_ms`;

/** Every value of a field. A parser makes a list of a name that came twice. */
function valuesOf(data: object, name: string): unknown[] {
  const { getAll } = data as { getAll?: unknown };
  // As an object, `data` is what a robot sent: a field called "getAll" is a text and no function.
  if (typeof getAll === "function") return getAll.call(data, name) as unknown[];
  const value = (data as Record<string, unknown>)[name];
  return (Array.isArray(value) ? value : [value]).filter((each) => each != null);
}

/**
 * Judges a form that holds a SpamTrap, on the server that receives it: the FormData or the
 * URLSearchParams of a request, or its fields as an object. It never throws, whatever was sent, and
 * decides nothing. A form without a trap is "human".
 *
 * It stops simple robots only. A limit on requests is still the server's work.
 */
export function readSpamTrap(
  formData: FormData | URLSearchParams | Record<string, unknown>,
  { name = SPAM_TRAP_NAME, minSeconds = 3 }: ReadSpamTrapOptions = {},
): SpamVerdict {
  const data: object = Object(formData ?? {});
  const trap = valuesOf(data, name);
  if (trap.length === 0) return { verdict: "human", reasons: [] };

  // "" is what the page sends without a script. Any other text there is a robot's own.
  const times = valuesOf(data, spamTrapTimeName(name)).filter((time) => time !== "");
  const known = times.filter((time) => typeof time !== "object" && /^\d+$/.test(String(time)));
  const reasons: SpamVerdict["reasons"] = [];
  if (trap.some((value) => value !== "") || known.length < times.length) reasons.push("filled");
  if (known.length === 0) reasons.push("no-script");
  else if (known.some((time) => Number(time) < minSeconds * 1000)) reasons.push("too-fast");
  return {
    verdict: reasons.some((reason) => reason !== "no-script") ? "suspect" : "human",
    reasons,
  };
}
