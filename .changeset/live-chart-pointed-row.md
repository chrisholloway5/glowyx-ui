---
"glowyx-ui": patch
---

Keep Live Chart's tooltip on the row under the pointer for as long as that row is in the window, also when the pointer moves or taps in the very moment the window moves on. Until now the tooltip could stay on the row from before, or show the one beside it, until the next move. A `ChartFrame` of your own that moves by itself does the same with `cursor={{ holds: true }}`.
