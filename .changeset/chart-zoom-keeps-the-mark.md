---
"glowyx-ui": patch
---

Keep a Horizon Chart's row and a Bump Chart's line marked under a mouse that rests while ChartZoom zooms or moves the chart. Until now the mark went out until the mouse moved, and the tooltip of a long Horizon Chart jumped to its top. A component of your own that moves the range calls `useChartActive().cursor.hold()` right before.
