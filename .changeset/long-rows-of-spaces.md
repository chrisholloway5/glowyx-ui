---
"glowyx-ui": patch
---

Let `convertValue`, `checkRows`, `phoneHref`, `parseRecurrence`, `noOrphan` and `parseVtt` stay quick with a text from outside that holds a very long row of spaces, or of the same signs. Until now 60,000 of them in a row took one to four seconds. The same goes for what is pasted into an Agent Plan, an Inline Edit, a Phone Input, a Prompt Template, a Quantity Stepper or a Variant Matrix, for the words of a link in a Link Guard, and for JSON with a long text in a Code Field, where it took that long at each key.

In a WebVTT file, a voice with nothing but spaces for a name (`<v  >`) is one without a name now, as `<v >` was already.
