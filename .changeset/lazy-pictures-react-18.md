---
"glowyx-ui": patch
---

With React 18, load the pictures of Media Picker, Lightbox, Link Preview, Review Card, Gift Options, Article Parts and Image Trail only when they come near, as with React 19. React 18 hands an `<img>` its attributes in the order they are written, and `src` came before `loading`. The same goes for your own pictures: with React 18, write `loading="lazy"` before `src`. Article Parts with `priority` no longer writes a warning into the console there.
