---
"glowyx-ui": patch
---

Let `highlightCode`, and with it Highlight Code, be done at once with a shell script that has very many `=` in a row, such as `class=class=class=`. Until now 100,000 characters of them took seconds. A value that a sign or the end of the text follows, such as `on` in `DEBUG=on;`, is no longer coloured like a command.
