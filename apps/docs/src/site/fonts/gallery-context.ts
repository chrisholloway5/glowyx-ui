"use client";

import { createContext, useContext } from "react";

/** What the gallery's filters know of a line. */
export interface Row {
  id: string;
  title: string;
  /** Left out for a pairing. */
  family?: {
    class: string;
    scripts: readonly string[];
    /** What the letters it is made for weigh. Left out for a font in a hundred files. */
    kb?: number | undefined;
    /** The site has only a part of it, so what is missing here isn't known to be missing. */
    partial?: true | undefined;
  };
}

export interface Gallery {
  /** The visitor's words. Empty: each font shows its own. */
  text: string;
  /** What each font can't write of the visitor's words, once that is known. */
  missing: ReadonlyMap<string, readonly string[]> | null;
  weight: 400 | 700;
  /** The ids that fit the filters. `null`: all. */
  shown: ReadonlySet<string> | null;
  /** Changes when the lines have another width or size. */
  fit: string;
  /** How many lines the visitor's words take at the least. */
  rows: number;
  tell: (row: Row) => void;
}

export const GalleryContext = createContext<Gallery>({
  text: "",
  missing: null,
  weight: 400,
  shown: null,
  fit: "",
  rows: 1,
  tell: () => {},
});

export const useGallery = () => useContext(GalleryContext);
