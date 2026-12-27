/** `true` for yes. `false` or a text, which is the reason, for no. */
export type AccessAnswer = boolean | string;

export type AccessCheck = (can: string, on?: unknown) => AccessAnswer | Promise<AccessAnswer>;

export interface Known {
  status: "pending" | "yes" | "no" | "failed";
  reason?: string | undefined;
}

type GetKey = ((on: unknown) => string) | undefined;

/**
 * What tells one thing from another: its id where it has one, and what it is, for an order and an
 * invoice may both be number 7.
 */
function nameOf(on: unknown): string {
  const { id, kind, type } = (on ?? {}) as { id?: unknown; kind?: unknown; type?: unknown };
  return JSON.stringify([id ?? on, kind, type], (_, part) =>
    typeof part === "bigint" ? `${part}n` : part,
  );
}

/** The answers that are known, each asked once. */
export function createStore(first: AccessCheck, firstKey: GetKey) {
  const known = new Map<string, Known>();
  const listeners = new Set<() => void>();
  let stamp = 0;
  let check = first;
  let getKey = firstKey;
  const store = {
    /** The check of this render. */
    use(next: AccessCheck, nextKey: GetKey) {
      check = next;
      getKey = nextKey;
    },
    nameOf: (on: unknown) => (getKey && on !== undefined ? getKey(on) : nameOf(on)),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    stamp: () => stamp,
    read(key: string, can: string, on: unknown): Known {
      const have = known.get(key);
      if (have) return have;
      const keep = (answer: Known) => {
        known.set(key, answer);
        return answer;
      };
      const from = (answer: AccessAnswer): Known =>
        answer === true
          ? { status: "yes" }
          : { status: "no", reason: answer === false ? undefined : answer };
      const later = (answer: Known) => {
        keep(answer);
        stamp += 1;
        for (const listener of listeners) listener();
      };
      try {
        const answer = check(can, on);
        if (typeof answer !== "object") return keep(from(answer));
        answer.then(
          (value) => later(from(value)),
          () => later({ status: "failed" }),
        );
        return keep({ status: "pending" });
      } catch {
        return keep({ status: "failed" });
      }
    },
    forget(keys: readonly string[]) {
      for (const key of keys) {
        if (known.get(key)?.status === "failed") known.delete(key);
      }
      stamp += 1;
      for (const listener of listeners) listener();
    },
  };
  return store;
}

/** One answer of several: all have to be yes, or one is enough. */
export function combine(answers: readonly Known[], need: "all" | "one"): Known {
  const yes = answers.filter((each) => each.status === "yes").length;
  if (need === "one" ? yes > 0 : yes === answers.length) return { status: "yes" };
  const refused = answers.find((each) => each.status === "no" || each.status === "failed");
  const pending = answers.some((each) => each.status === "pending");
  // With "all" one no is enough. With "one" the others may still say yes.
  if (pending && (need === "one" || !refused)) return { status: "pending" };
  // One of none at all is a no.
  return refused ?? { status: "no" };
}
