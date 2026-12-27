import { pieceWords } from "../../items/words.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** generated/words.ts: the English words of every piece, for the guide to other languages and words.json. */
export const wordList: PageWriter = (all) =>
  new Map([
    [
      "generated/words.ts",
      `${HEAD}import type { PieceWords } from "../content/words.ts";

export const pieces: readonly PieceWords[] = ${JSON.stringify(pieceWords(all))};
`,
    ],
  ]);
