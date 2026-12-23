/**
 * How Changesets writes packages/ui/CHANGELOG.md (.changeset/config.json names this file).
 * The default generator starts every note with a commit hash, which tells a reader nothing.
 */
interface Note {
  summary: string;
  commit?: string;
}

/** A note becomes a bullet. One long enough to have headings is printed as written. */
function getReleaseLine({ summary }: Note): string {
  if (/^#{1,6} /m.test(summary)) return summary;
  const [first, ...rest] = summary.split("\n");
  return [`- ${first}`, ...rest.map((line) => (line.trim() ? `  ${line}` : ""))].join("\n");
}

/** There is one public package, so no release only passes on another's. */
function getDependencyReleaseLine(): string {
  return "";
}

export default { getReleaseLine, getDependencyReleaseLine };
