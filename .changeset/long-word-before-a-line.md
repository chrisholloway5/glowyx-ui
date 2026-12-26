---
"glowyx-ui": patch
---

Let `findText`, and with it Search Highlight, be done at once when it looks for whole words in a text with a very long row of letters that belong together as one sign, and something after it. Until now 100,000 Korean letters of that kind and a line break could take ten seconds.
