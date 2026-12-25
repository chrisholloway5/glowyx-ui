---
"glowyx-ui": minor
---

Font List has 533 fonts and 54 pairings instead of 130 and 20, and Font Fallbacks the measures of all of them. There are now fonts for ten more scripts, such as Tibetan, Cherokee and Adlam. A pairing with a font for another script than Arabic names it as `script`, and `licence` can also be `"UFL-1.0"`. An app that imports `fontList` loads 27 kB gzipped where it was 7, and with `fontFallbacks` 13 kB where it was 4.5. The fonts themselves are still not in the package.
