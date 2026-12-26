---
"glowyx-ui": patch
---

Style less again on a page inside `AppShell`, `SidebarProvider`, `Container` or `Tabs`. With an inset sidebar, a bleed to the screen or enclosed tabs in the stylesheet, whatever came or went in them had all that they hold styled again. For this, `AppShellHeader` has to stand before `AppShellBody` in the `AppShell`, as it does in every example. Behind it, the header no longer has the ground of an inset sidebar, and the sidebars no longer glide along with a header that leaves.
