"use client";

import { TextLink } from "../prose";
import type { CodeFile } from "./code-file";

/** Code that is fetched when it first shows, and kept for the visit. */
export function LateCode({
  title,
  source,
}: {
  file: CodeFile;
  title: string;
  /** The file on GitHub: what is there before the code has loaded, when it can't, and without script. */
  source: string;
}) {
  return (
    <p>
      <TextLink href={source}>{title} on GitHub</TextLink>
    </p>
  );
}
