import { useEffect, useMemo, useState } from "react";
import type { CountryCode } from "@/content/shop";
import { askCode, type CodeAnswer, type Wanted } from "./server";

/**
 * What the codes in the basket do. The server is asked again when the goods or the country change: a code may need a
 * certain sum. Until it has answered, the last answer counts.
 */
export function useCodes(codes: readonly string[], lines: readonly Wanted[], country: CountryCode) {
  const [answers, setAnswers] = useState<Readonly<Record<string, CodeAnswer>>>({});
  const key = JSON.stringify([codes, lines, country]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the key is all of them by what is in them
  useEffect(() => {
    if (codes.length === 0) return;
    let isLatest = true;
    Promise.all(
      codes.map((code) =>
        askCode(code, lines, country).then(
          (answer) => [[code, answer] as const],
          // No answer: what was known of it stays.
          () => [],
        ),
      ),
    ).then((found) => {
      if (isLatest) setAnswers((last) => ({ ...last, ...Object.fromEntries(found.flat()) }));
    });
    return () => {
      isLatest = false;
    };
  }, [key]);

  return useMemo(() => codes.map((code) => ({ code, answer: answers[code] })), [codes, answers]);
}
