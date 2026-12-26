---
"glowyx-ui": patch
---

Draw a chart with `valueScale="log"` and `valueAxis={{ ticks: 1 }}` for every pair of values. Until now its axis could begin at 0, which a log scale has no place for, as it did for 6.01 and 12: then the chart stayed empty.
