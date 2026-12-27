---
"glowyx-ui": patch
---

A page from a server is taken over as it is where the server and the browser write a date, a time, a number, a price or a list of names differently, such as "Thursday 1 January" and "Thursday, 1 January". Until now React reported an error and drew the page anew. The server's words stay until the value changes. This holds for calendars, date and time fields, Wheel Picker, Relative Time, Invoice, Data Table, Price, Number Text, Meter, Rating, Cart, all charts and whatever else writes such a text. In a chart, a `format` of your own that writes a day has to name its `timeZone`.
