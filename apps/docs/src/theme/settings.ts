/** What a visitor chooses in the theme maker. Everything else is worked out from it. */
export interface ThemeSettings {
  /** The theme it starts from: the id of an entry. "theme" is our own. */
  from: string;
  /** Six-digit hex, lower case. */
  brand: string;
  /** In rem, 0 to 1.5 in steps of 0.125. */
  radius: number;
  /** The id of a font's entry, or "page", which leaves the page's own font alone. */
  font: string;
}

export const defaultSettings: ThemeSettings = {
  from: "theme",
  brand: "#2351de",
  radius: 1,
  font: "page",
};
