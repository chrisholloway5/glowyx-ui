/** The variables as the pages about them hold them. Written into generated/variables.ts. */

export type VariableType =
  | "color"
  | "size"
  | "radius"
  | "shadow"
  | "time"
  | "ease"
  | "font"
  | "number"
  | "gradient"
  | "keyword";

/**
 * One variable, its name without dashes. Of the last three what is missing or empty is as it was before:
 * dark as light, wireframe as light, and wireframe by night as by day.
 */
export type VariableRow = readonly [
  name: string,
  type: VariableType,
  what: string,
  light: string,
  dark?: string,
  wireframe?: string,
  wireframeDark?: string,
];

export interface VariablePart {
  /** The end of its address on the group's page. "" for a group that is one part. */
  id: string;
  title: string;
  /** The page of the piece whose variables these are. */
  href?: string;
  /** For a text style: what its four variables begin with, "glowyx-text-body". */
  style?: string;
  rows: readonly VariableRow[];
}

export interface VariableGroup {
  id: string;
  title: string;
  lead: string;
  parts: readonly VariablePart[];
}

export const countOf = ({ parts }: Pick<VariableGroup, "parts">) =>
  parts.reduce((total, { rows }) => total + rows.length, 0);

/**
 * The groups with only what fits every word of `query`, however it is written: "card text",
 * "--card-foreground" and "var(--card)" all find a card's.
 */
export function findVariables(
  groups: readonly VariableGroup[],
  query: string,
): readonly VariableGroup[] {
  const words = query
    .toLowerCase()
    .replace(/var\(|[(),;:]/g, " ")
    .split(/\s+/)
    .map((word) => word.replace(/^-+/, ""))
    .filter(Boolean);
  if (words.length === 0) return groups;
  return groups.flatMap((group) => {
    const parts = group.parts.flatMap((part) => {
      const rows = part.rows.filter(([name, , what]) => {
        const text = `${name} ${name.replaceAll("-", " ")} ${what} ${part.title} ${group.title}`
          .toLowerCase()
          .replaceAll("colour", "color");
        return words.every((word) => text.includes(word.replaceAll("colour", "color")));
      });
      return rows.length > 0 ? [{ ...part, rows }] : [];
    });
    return parts.length > 0 ? [{ ...group, parts }] : [];
  });
}
