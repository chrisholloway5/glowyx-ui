---
"glowyx-ui": patch
---

Leave a row out of a chart when its time is a year that no `Date` can hold, such as "+491234", also with a `timeZone` other than UTC. Until now such a text ended in "RangeError: Invalid time value", and the chart was gone.
