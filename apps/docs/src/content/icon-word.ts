/** The titles that aren't the category's own word: names in code are American, and our texts British. */
const titles: Readonly<Record<string, string>> = { ai: "AI", favorites: "Favourites" };

/** The title of a category of drawn icons: "arrows" gives "Arrows". */
export const iconTitle = (category: string): string =>
  titles[category] ?? `${category.charAt(0).toUpperCase()}${category.slice(1)}`;

/** The category that has this title. */
export const iconCategory = (title: string): string =>
  Object.keys(titles).find((category) => titles[category] === title) ?? title.toLowerCase();

/** A category of drawn icons before the word "icons": "Arrows" gives "arrow", for "All arrow icons". */
export function iconWord(title: string): string {
  // Business, Status and Logistics aren't plurals.
  const one = title.replace(/(?<!s|u|ic)s$/, "");
  return one === "AI" ? one : one.toLowerCase();
}

/** The name of a category's page: "Arrow icons". */
export function iconsTitle(title: string): string {
  const word = iconWord(title);
  return `${word.charAt(0).toUpperCase()}${word.slice(1)} icons`;
}
