import { wordsIn } from "../passages";
import type { Passage } from "../types";

export interface Place {
  file: { id: string; name: string };
  passage: Passage;
  score: number;
}

/** So that "pressing", "presses" and "pressed" find each other. It is rough, and enough for a stand-in. */
const stem = (word: string) =>
  word.length > 4 ? word.replace(/(?:ings?|ed|es|s|e)$/, "") : word.replace(/s$/, "");

/** Looks for the words of a question in files, the best passages first. A rare word counts for more than a common one. */
export function lookFor(
  question: string,
  files: readonly { id: string; name: string; passages: readonly Passage[] }[],
): Place[] {
  const wanted = [...new Set(wordsIn(question).map(stem))];
  const places = files.flatMap((file) =>
    file.passages.map((passage) => ({
      file: { id: file.id, name: file.name },
      passage,
      title: new Set(wordsIn(`${file.name} ${passage.heading}`).map(stem)),
      words: new Set(wordsIn(passage.text).map(stem)),
    })),
  );
  const rare = new Map(
    wanted.map((word) => {
      const found = places.filter(({ title, words }) => title.has(word) || words.has(word)).length;
      return [word, found === 0 ? 0 : Math.log(1 + places.length / found)];
    }),
  );
  return places
    .map(({ file, passage, title, words }) => {
      let score = 0;
      for (const [word, weight] of rare) {
        if (words.has(word)) score += weight;
        if (title.has(word)) score += weight * 1.5;
      }
      return { file, passage, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}
