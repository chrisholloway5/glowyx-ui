/** What the theme maker is given, written by scripts/docs/pages/theme-data.ts into generated/theme-starts.ts and maker-fonts.ts. */

/** A theme of ours that the maker can start from. */
export interface ThemeStart {
  id: string;
  title: string;
  /** Its main colour in light mode, as a six-digit hex. */
  brand: string;
  /** Its corner, in rem. */
  radius: number;
}

/** A font that a whole interface can be set in, or a pairing. Each stack is a value of `font-family`. */
export interface MakerFont {
  /** The id of its entry. It stands in shared links. */
  id: string;
  title: string;
  group: "Pairings" | "Sans" | "Serif" | "Slab";
  body: string;
  heading?: string;
  mono?: string;
  /** The npm packages it comes from, each with what an app imports of it. */
  from: readonly { name: string; sheets: readonly string[] }[];
}
