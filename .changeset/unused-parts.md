---
"glowyx-ui": patch
---

**Your app gets less script.** A bundler now leaves out the parts of our files that you don't use, with all that only they need. A whole page made of our components gets 3 to 23 kB lighter, gzipped, and a page with PaymentMethodPicker but without its PaymentMethodActions 61 kB.
