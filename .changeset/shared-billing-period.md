---
"glowyx-ui": minor
---

A `BillingPeriodProvider` inside another one shares its period, so all pricing sections in one provider change together, and a screen reader hears it once. One with a `value` or a `defaultValue` keeps its own, as before.
