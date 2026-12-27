---
"glowyx-ui": patch
---

useRemembered: a list or an object written straight into `defaultValue` or `serverValue`, such as `defaultValue: []`, is the same `value` in every render for as long as it says the same. It used to be another one each time while nothing was stored, so an effect that depended on `value` and set state never came to rest.
