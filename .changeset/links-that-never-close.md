---
"glowyx-ui": patch
---

Let `completeMarkdown` stay quick with a text full of links that are never closed, such as `[](` again and again. Until now 60,000 characters of them took seconds at each call. As the programs that draw Markdown do, it takes nothing for an address that has more than 32 open round brackets in one another, nor a title in round brackets that has another one in it.
