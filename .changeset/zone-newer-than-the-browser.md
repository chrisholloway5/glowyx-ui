---
"glowyx-ui": patch
---

Open Time Zone Select in a browser that is older than one of the zones. In one from before 2025, which doesn't know "America/Coyhaique", opening the list could throw and take the page down with it, when the browser or its reader had a zone under a name that isn't on our list, such as "Etc/GMT+5". `timeZoneGroups` did the same.
