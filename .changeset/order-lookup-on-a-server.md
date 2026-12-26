---
"glowyx-ui": patch
---

Fix a server's work in `useOrderLookup`, which grew with the square of the number of things: with 4,000 of them that all ask for their number it took 1.1 seconds, and now takes 0.02.
