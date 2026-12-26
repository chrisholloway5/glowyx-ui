---
"glowyx-ui": patch
---

What leads somewhere drops an address that begins with `javascript:`, as `Link` does: a button, a card or a tag that is a link, the links of menus, breadcrumbs, page numbers and every navigation, the page of a comment's author, the file of an upload, the frame of Browser Frame, an effect such as Tilt Card and the like. It may be their own `href`, or the `href` or `to` of the link in `render`. The words stay, and nobody can follow them. With React 18, such an address from a stranger could run in the page. React 19 stops it by itself.

A link with `href="javascript:void(0)"` and an `onClick` does nothing any more. Take a Button for it, with `variant="link"` if it should look like a link. `SECURITY.md` says which links stay as you wrote them.
