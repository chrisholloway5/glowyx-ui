---
"glowyx-ui": patch
---

Calendars, date and time fields, Relative Time, Invoice, Data Table and all others that write a date or a time: a page from a server is taken over as it is where the server and the browser write a day differently ("Thursday 1 January" and "Thursday, 1 January"), and no longer drawn anew with an error. The server's words stay until the day changes.
