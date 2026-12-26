---
"glowyx-ui": patch
---

Let `findText`, and with it Search Highlight, be done at once when it looks for whole words in a text with a very long row of letters that belong together as one sign, and something after it. Until now 100,000 Korean letters of that kind and a line break could take ten seconds. From the middle of a word it now goes straight on to the next one, which makes one very long word with accents about three times as quick.
