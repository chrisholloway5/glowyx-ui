---
"glowyx-ui": patch
---

Let `completeMarkdown` stay quick with a text full of links that are never closed, such as `[](` again and again, and with a long row of backticks. Until now 60,000 characters of them took seconds at each call, and in `splitMarkdownBlocks` too a long row of tabs in a block of code. As the programs that draw Markdown do, it takes nothing for an address that has more than 32 open round brackets in one another, nor a title in round brackets that has another one in it, nor a title that stands behind `[a]:` without an address.
