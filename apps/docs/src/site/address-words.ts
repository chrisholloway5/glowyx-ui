/** The parts of an address that name no page: folders, and what a host adds. */
const FOLDERS = new Set([
  "docs",
  "components",
  "blocks",
  "templates",
  "hooks",
  "index",
  "examples",
  "categories",
]);

/** What somebody was after, from the address they tried: "/docs/components/DropdownMenu.html" → "dropdown menu". */
export function addressWords(address: string): string {
  const parts = address
    .split("/")
    .map((part) => part.replace(/\.[a-z]{2,4}$/i, ""))
    .filter((part) => part && !FOLDERS.has(part.toLowerCase()));
  return (parts.at(-1) ?? "")
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();
}
