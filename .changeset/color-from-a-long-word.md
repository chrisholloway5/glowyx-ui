---
"glowyx-ui": patch
---

Let `parseColor` give `null` for a very long word, as it does for any other text that is no colour. Until now 40,000 letters in a row, pasted into a colour field, threw an error.
