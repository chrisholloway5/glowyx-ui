---
"glowyx-ui": patch
---

Let `convertValue`, `checkRows`, `phoneHref`, `parseRecurrence`, `noOrphan`, `parseVtt` and what is pasted into a Phone Input stay quick with a text from outside that holds a very long row of spaces, or of the same signs. Until now 60,000 of them in a row took one to four seconds.

In a WebVTT file, a voice with nothing but spaces for a name (`<v  >`) is one without a name now, as `<v >` was already.
