---
"glowyx-ui": minor
---

Add `useWebSocket`: a WebSocket that comes back after a cut, with pauses that grow, and at once when the network does. It finds a dead connection, asks for a fresh address at each try and can keep messages until it is open.
