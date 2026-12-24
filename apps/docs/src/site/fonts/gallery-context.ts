"use client";

import { createContext, useContext } from "react";
import type { Signs } from "./signs";

/** What the gallery's filters know of a line. */
export interface Row {
  id: string;
  title: string;
  /** What else people call it, or what it is for. */
  words: string;
  /** Left out for a pairing. */
  family?: { class: string; scripts: readonly string[]; kb: number };
}

export interface Gallery {
  /** The visitor's words. Empty: each font shows its own. */
  text: string;
  /** What each font can write, once somebody has typed something. */
  signs: ReadonlyMap<string, Signs> | null;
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
  signs: null,
  shown: null,
  fit: "",
  rows: 1,
  tell: () => {},
});

export const useGallery = () => useContext(GalleryContext);
