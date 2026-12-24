/** A category of drawn icons before the word "icons": "Arrows" gives "arrow", for "All arrow icons". */
export function iconWord(title: string): string {
  // Business and Status aren't plurals.
  const one = title.replace(/(?<![su])s$/, "");
  return one === "AI" ? one : one.toLowerCase();
}

/** The name of a category's page: "Arrow icons". */
export function iconsTitle(title: string): string {
  const word = iconWord(title);
  return `${word.charAt(0).toUpperCase()}${word.slice(1)} icons`;
}
