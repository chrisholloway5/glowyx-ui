---
"glowyx-ui": patch
---

Fix the page jumping, in Chrome and Safari, each time somebody goes with the Tab key into a bar that sticks to an edge of the window: Navbar, App Shell's header and footer, Sticky Bar, Bottom Nav, Table of Contents as a bar and Data Table Pagination. The page still moves once when Tab leads into a bar that has hidden itself while scrolling, and in Chrome when a script gives the focus to a field in a bar: call `focus({ preventScroll: true })` there.
