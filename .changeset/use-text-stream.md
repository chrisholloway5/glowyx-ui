---
"glowyx-ui": minor
---

**useTextStream:** reads an answer while your server is still writing it, as plain text, as events or line by line, and lets people stop it or try again. No letter and no event breaks where the network cuts it, and an old answer never writes into a new one. `readTextStream` does the same without React.
