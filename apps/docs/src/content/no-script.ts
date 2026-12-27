/**
 * The look of a page without script: what would do nothing is gone, and what script would open is open. The
 * rules are a file, which only a browser without script fetches (site/no-script-style.tsx): in the page they
 * would come twice with every page of the site, in its HTML and in its data.
 */
export const NO_SCRIPT = "/no-script.css";

/**
 * They stand in Tailwind's first layer, because Tailwind hides `[hidden]` with `!important`, and among important
 * rules the earliest layer wins.
 */
export const noScriptCss = `@layer theme {
html { --head: 0px !important }
body > header { position: static !important }
[data-needs-script] { display: none !important }
[data-main-nav] { display: flex !important; flex-wrap: wrap }
[data-docs-aside] { display: block !important; order: 1 }
.finder-strip { display: block !important }
.docs-nav [data-slot=collapsible-trigger] { pointer-events: none }
.docs-nav [data-slot=collapsible-trigger] svg { display: none !important }
[role=tabpanel][data-tab] { display: block !important }
[data-tab]::before { content: attr(data-tab); display: block; font-weight: 600; margin-block: 1rem .5rem }
[data-slot=tabs-list]:has(~ [data-tab]) { display: none !important }
@media (width < 64rem) {
  body > header > div { padding-block: .75rem .25rem !important }
  [data-main-nav] { gap: 0 !important; margin-inline: -.625rem !important }
}
@media (width < 30rem) {
  [data-main-nav] { margin-inline: -.375rem !important }
  [data-main-nav] a { padding-inline: .375rem !important }
  [data-main-nav] a::after { inset-inline: .375rem !important }
}
@media (min-width: 64rem) { [data-docs-aside] { order: 0 !important } }
}
`;
