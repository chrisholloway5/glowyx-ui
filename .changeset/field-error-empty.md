---
"glowyx-ui": patch
---

FieldError: with `undefined`, `null`, `false` or an empty text inside, it shows the message of the browser, of `validate` or of Form's `errors`, as when it has nothing inside. A form library's message no longer hides the server's.
