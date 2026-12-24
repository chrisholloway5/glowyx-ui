import { readCode } from "./code-files";
import { LoadedCode } from "./loaded-code";

/**
 * The code of a file, by its path in `codeFiles`. The page has only a link to it and fetches it when
 * somebody opens the tab it is in: with it in the page, a template's page weighed 4.5 MB, and
 * hundreds of those don't fit on GitHub Pages.
 */
export function CodeFile({ path, title }: { path: string; title: string }) {
  const lines = readCode(path).trimEnd().split("\n").length;
  return <LoadedCode path={path} title={title} lines={lines} />;
}
