---
"glowyx-ui": patch
---

Let `parseCron` read a step of more than 308 digits like any other that goes beyond the last number. Until now it threw an error, though it is there to say what is wrong with a text.
