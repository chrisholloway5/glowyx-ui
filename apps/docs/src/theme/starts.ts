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

export interface MakerFace {
  /** As its npm package names it: "Onest Variable". */
  family: string;
  /** What stands in for it while it loads. */
  fallback: string;
  /** Its npm package. */
  from: string;
  /** Left out for a variable font. */
  weights?: readonly string[];
}

/** A font that a whole interface can be set in, or a pairing. */
export interface MakerFont {
  /** The id of its entry. It stands in shared links. */
  id: string;
  title: string;
  group: "Pairings" | "Sans" | "Serif" | "Slab";
  body: MakerFace;
  heading?: MakerFace;
  mono?: MakerFace;
}
