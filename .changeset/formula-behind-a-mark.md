---
"glowyx-ui": patch
---

Let `toCsv` and `toTsv` put their apostrophe also before a formula that begins with an invisible byte order mark. In the first cell of a file without a mark of its own, or of a table that is copied, the mark could be dropped when the text is read, and the formula was then the first thing in the cell. A text that begins with such a mark now stands in quotes, so that `parseCsv` and `parseTsv` give all of it back.
