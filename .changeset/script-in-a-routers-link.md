---
"glowyx-ui": patch
---

Let `Link` drop an address that begins with `javascript:` also when it is the `href` or `to` of the router's link in `render`. Until now it looked only at its own `href`. With React 18, such an address from a stranger could run in the page. React 19 stops it by itself.
