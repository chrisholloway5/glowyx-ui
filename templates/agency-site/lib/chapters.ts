import { words } from "@/content/words";
import type { ContentFile } from "./files";
import { checkLinks } from "./links";
import type { Inline } from "./text";

export interface Chapter {
  id: string;
  title: string;
  paragraphs: Inline[][];
  quote?: { text: string; name: string; role: string | undefined };
}

/** The text of a project, cut at its headings. A chapter has paragraphs, and one quotation at its end. */
export function chaptersOf(file: ContentFile): Chapter[] {
  checkLinks(file);
  const chapters: Chapter[] = [];
  let last: Chapter | undefined;
  for (const block of file.blocks) {
    if (block.kind === "heading") {
      last = { id: block.id, title: block.text, paragraphs: [] };
      chapters.push(last);
      continue;
    }
    if (!last) {
      last = { id: "began", title: words.first, paragraphs: [] };
      chapters.push(last);
    }
    if (block.kind === "list" || last.quote)
      throw file.wrongIn(
        block,
        "a project has paragraphs, and one quotation at the end of a chapter",
      );
    if (block.kind === "paragraph") last.paragraphs.push(block.inside);
    else {
      const [name, role] = block.by;
      if (!name) throw file.wrongIn(block, "a quotation ends with > -- Name | What they do");
      last.quote = { text: block.text, name, role };
    }
  }
  return chapters;
}
