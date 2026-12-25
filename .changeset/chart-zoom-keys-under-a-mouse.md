---
"glowyx-ui": patch
---

Zoom with `+`, `-` and `0` round the row under a mouse that rests on the plot, and keep the tooltip on it. Until now each press put the tooltip on another row, and zoomed away from the one that was read. The tooltip also stays when a key presses a button of the zoom. When a stretch is marked with the mouse it no longer jumps to another row: it stays on its own, or goes out until the mouse moves if that row lies outside of the stretch.
