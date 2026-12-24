/**
 * What changes for people whose browser runs no scripts: every tab's panel shows, under its name, and
 * what would do nothing without a script is gone (`data-needs-script`). It stands in Tailwind's first
 * layer, because Tailwind keeps `[hidden]` hidden with `!important` in a later one, and among
 * important rules the first layer wins.
 */
const css = `@layer theme{[data-panel][hidden],[data-docs-list]{display:block!important}[data-needs-script]{display:none!important}[data-panel]{margin-top:1rem!important}[data-panel]::before{content:attr(data-panel);display:block;margin-bottom:.5rem;font-weight:600}}`;

export function NoScriptStyle() {
  return (
    <noscript>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string written here, no user input */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
    </noscript>
  );
}
