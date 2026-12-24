"use client";

import { useVisitTheme } from "./theme/apply";

/** Says why the pictures look other than the site, for whoever has dressed it in another theme. */
export function PictureNote() {
  return useVisitTheme() ? <> The pictures show our own theme, the pages yours.</> : null;
}
