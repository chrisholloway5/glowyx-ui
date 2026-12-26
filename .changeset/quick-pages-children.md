---
"glowyx-ui": patch
---

Type without a wait in a field inside a long `Table`, or anywhere on a page in `AppShell`. For each letter, Chrome styled every row of such a table again, about a second with 1,000 of them, or all that the shell holds. The cause was a rule of `SidenoteArea`, on pages without one too, together with how Avatar, Stack, Description List, Callout and others ask for what is in them.
