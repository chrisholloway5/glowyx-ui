import { AnimatedUnderline, type AnimatedUnderlineProps } from "glowyx-ui";
import type { CSSProperties } from "react";

const variants = ["draw", "center", "through", "retreat", "lift", "wave", "fill"] as const;
const link: CSSProperties = { display: "inline-block", padding: 16, textDecoration: "none" };

/** Each in a link with some padding, whose words are the variant's name. */
const links = (props: AnimatedUnderlineProps = {}) => (
  <nav style={{ maxWidth: 600 }}>
    {variants.map((variant) => (
      <a key={variant} href={`#${variant}`} style={{ ...link, color: "var(--primary)" }}>
        <AnimatedUnderline variant={variant} data-testid={variant} {...props}>
          {variant}
        </AnimatedUnderline>
      </a>
    ))}
  </nav>
);

export const Links = () => links();
/** Slow enough to look at on the way. */
export const Slow = () => links({ duration: 5 });
export const Held = () => links({ active: true, thickness: "thick" });

export const Thick = () => links({ thickness: "thick" });

/** Black words, and a red line that is held. */
export function TwoLines() {
  return (
    <p style={{ width: 180, font: "24px/2 monospace", color: "black" }}>
      <AnimatedUnderline active thickness="thick" color="rgb(255, 0, 0)" render={<a href="#a" />}>
        aaaa aaaa aaaa aaaa
      </AnimatedUnderline>
    </p>
  );
}
