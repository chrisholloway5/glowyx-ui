import { useMemo } from "react";
import { papers } from "@/content/papers";
import { useFiles } from "./files";
import { passagesOf } from "./passages";
import type { Paper } from "./types";

export interface Readable extends Paper {
  /** One that somebody has added. */
  isOwn: boolean;
  /** Whether its text is Markdown. */
  isMarkdown: boolean;
}

/** A file by its id: one of the papers, or one of this browser. `undefined` until it is known, `null` for none. */
export function usePaper(id: string | null): Readable | null | undefined {
  const { files, ready } = useFiles();
  return useMemo(() => {
    const paper = papers.find((each) => each.id === id);
    if (paper) return { ...paper, isOwn: false, isMarkdown: true };
    const own = files.find((file) => file.id === id);
    if (own) {
      return {
        id: own.id,
        name: own.name,
        about: "",
        passages: passagesOf(own.text),
        isOwn: true,
        isMarkdown: /\.(?:md|markdown)$/i.test(own.name),
      };
    }
    return ready ? null : undefined;
  }, [id, files, ready]);
}
