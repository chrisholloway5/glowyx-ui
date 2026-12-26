---
"glowyx-ui": patch
---

Fix the first press on an action of Selection Bar, or of Data Table Bulk Bar, being lost right after "Select all 31". The button for all went as soon as it lost the focus, and the actions moved away from under the pointer. It now stays until the press is over.
