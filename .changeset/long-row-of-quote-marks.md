---
"glowyx-ui": patch
---

Let `completeMarkdown` take a text that ends in a long row of `>` below other words. Until now some 9,000 of them ended in "Maximum call stack size exceeded", and with it the part of the page that shows an answer while it is being written. A few thousand made each call slow.
