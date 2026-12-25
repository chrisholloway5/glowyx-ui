---
"glowyx-ui": patch
---

Show the first step of a Checkout open from the start when your steps stand in components of your own. It unfolded as the page loaded and pushed everything below it down, so a press there could miss. On a page that a server renders, go on passing the first step as `defaultValue`: the server can't see steps inside your own components.
