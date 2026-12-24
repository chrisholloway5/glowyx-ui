import { describe, few } from "./describe.ts";

/** Every class that the page's stylesheets have a rule for. */
function defined(): Set<string> {
  const found = new Set<string>();
  const collect = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        for (const [, name] of rule.selectorText.matchAll(/\.((?:\\[0-9a-f]{1,6} |\\.|[\w-])+)/g)) {
          if (name) found.add(name);
        }
      }
      if ("cssRules" in rule) collect(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) collect(sheet.cssRules);
  return found;
}

/**
 * Elements with a class of ours and nothing that marks them as ours, a data-slot or the class
 * glowyx: styles.css leaves those alone. A class that the example itself gave is the example's.
 */
export function strays(): string[] {
  const ours = defined();
  if (ours.size < 300) throw new Error(`Found only ${ours.size} classes in styles.css`);
  return few(
    Array.from(document.querySelectorAll("#root *, #root ~ *, #root ~ * *"))
      .filter((el) => !el.matches("[data-slot], .glowyx"))
      .flatMap((el) => {
        const given = new Set(el.getAttribute("data-example")?.split(/\s+/));
        const left = Array.from(el.classList).filter(
          // The browser writes a selector's class as CSS.escape does.
          (name) => !given.has(name) && !name.startsWith("piece-") && ours.has(CSS.escape(name)),
        );
        return left.length > 0
          ? [`${describe(el)} has ${left.join(" ")}, and neither data-slot nor the class glowyx`]
          : [];
      }),
  );
}
