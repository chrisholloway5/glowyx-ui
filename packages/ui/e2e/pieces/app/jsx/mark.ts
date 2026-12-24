import type { ElementType } from "react";

/**
 * Marks what an example writes, so that it can be told from what the library draws: `data-example`
 * holds the classes the example gave the element, and nothing when it gave none. A component gets it
 * only with a class, for the element it passes the class on to.
 */
export function mark(type: ElementType, props: Record<string, unknown>): Record<string, unknown> {
  const { className } = props;
  if (typeof type === "string") {
    return { ...props, "data-example": typeof className === "string" ? className : "" };
  }
  return typeof className === "string" ? { ...props, "data-example": className } : props;
}
