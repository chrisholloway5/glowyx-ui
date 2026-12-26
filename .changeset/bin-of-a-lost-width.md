---
"glowyx-ui": patch
---

Let `bins` count one value also when the given `width` is lost in its last digits, such as a billionth for a value of a million. Until now there was no bin at all. And let it take a `count` also with limits that are too close together to be divided, such as 0 and 5e-324. That threw an error.
