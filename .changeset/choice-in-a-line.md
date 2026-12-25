---
"glowyx-ui": patch
---

Keep a Checkbox or a Radio in a line of text where it is when somebody chooses it. A checkbox jumped by 1 pixel and a radio by 4. Both now stand beside the middle of the words: an empty one about 4 pixels lower than before, a chosen checkbox about 3, and a chosen radio where it was. The line itself can get up to 3 pixels less high, or 4 with `density-touch`. These numbers are for text of 14 to 18 pixels. In a flex or grid box, as in Field, nothing moves. To put one back, set `style={{ verticalAlign: "baseline" }}`.
