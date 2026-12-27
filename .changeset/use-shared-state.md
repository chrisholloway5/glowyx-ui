---
"glowyx-ui": minor
---

**useSharedState:** adds `createSharedState` and `useSharedState`, for state that several parts of an app share without a provider or a package. A component reads only the part it chooses and renders again when that part changes, and the store can be written to from outside React, such as in a socket's handler.
