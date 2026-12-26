---
"glowyx-ui": patch
---

Let `findText`, and with it Search Highlight, be done at once when it looks for whole words in a text that holds a very long one, such as an attachment in base64. Until now 100,000 letters in a row could take seconds. The same goes for very many signs that belong together as one.
