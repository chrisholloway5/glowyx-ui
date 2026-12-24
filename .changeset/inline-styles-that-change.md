---
"glowyx-ui": patch
---

With a card, a field or a label on the page, Chrome looked at the whole page again whenever an inline style changed, so on a phone what was dragged or counted up moved in jerks. It now looks at that element alone.
