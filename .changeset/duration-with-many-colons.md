---
"glowyx-ui": patch
---

Let `parseDuration` answer at once for a long row of numbers and colons, such as a column of times pasted into one field, and for a long row of dots. Until now a very long one kept the page busy for seconds.
