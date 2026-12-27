import { toInstant } from "glowyx-ui";
import { paper } from "@/content/paper";

/** A day or a moment on the paper's own clock as one that is the same everywhere. A day begins at its midnight. */
export const momentOf = (text: string): string =>
  /(?:Z|[+-]\d\d:\d\d)$/.test(text)
    ? text
    : new Date(
        toInstant(text.includes("T") ? text : `${text}T00:00`, paper.timeZone),
      ).toISOString();
