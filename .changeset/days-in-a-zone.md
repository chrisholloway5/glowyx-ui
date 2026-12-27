---
"glowyx-ui": patch
---

`searchRows`, `filterRows`, `facetCounts`, `testCondition`, `testQuery` and `pivotRows` take a `timeZone`: the day of a `Date` is then the same on a server and in the browser. Without one it is still the day where the code runs. A Data Table that begins with a search or a filter on a `Date` starts with the same rows on both, and a filter of the kind `choice` on a column of `Date`s finds the rows of the chosen day; it found none before.
