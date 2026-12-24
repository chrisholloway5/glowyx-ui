---
"glowyx-ui": minor
---

Forty components have variables of their own, such as `--glowyx-button-radius` and `--glowyx-table-cell-y`. Each component's page lists its own, and a class in `className` still comes before them. `duration` on `GradientText` and `blur` on `Aurora` are now set inline only when you pass them.

A class that you give `buttonVariants` itself, as in `buttonVariants({ className: "px-0" })`, now always wins. Before, `px-0` or `h-9` lost to the button's own.
