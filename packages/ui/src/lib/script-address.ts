/**
 * Keeps an address that runs a script out of a link. React 19 makes such an address harmless by itself,
 * and React 18 lets it through, so that one which somebody typed would run in the page.
 * Kept free of "use client" so any module can import it.
 */
import { createElement, isValidElement, type ReactNode } from "react";
import { unwrapElement } from "./unwrap-element.js";

/** Whether React writes it out as text: a string, a `URL`, and a list that JSON held in place of a string. */
const hasText = (place: unknown) =>
  typeof place === "string" || (typeof place === "object" && place !== null && "toString" in place);

/** Browsers skip spaces and control characters in front of an address, and line breaks and tabs within. */
export function runsScript(place: unknown): boolean {
  if (!hasText(place)) return false;
  const address = String(place).replace(/[\t\n\r]/g, "");
  let start = 0;
  while (start < address.length && address.charAt(start) <= " ") start++;
  return /^javascript:/i.test(address.slice(start));
}

/** What a link has that leads nowhere: its words stay, and nobody can follow it. */
const nowhere = { role: "link", "aria-disabled": "true" } as const;

/** The `href` of an `<a>`, or what it has instead when the address runs a script. */
export const linkTo = (
  href: string | undefined,
): { href?: string | undefined; role?: "link"; "aria-disabled"?: "true" } =>
  runsScript(href) ? nowhere : { href };

/** A router may call the place `to`. Inside a drawing it was `xlink:href`, and browsers still follow that. */
interface LinkLike extends Partial<Record<"href" | "to" | "xlinkHref" | "render", unknown>> {
  children?: ReactNode | undefined;
}

/**
 * The props of a part that may be a link. When its address runs a script, or that of the link in
 * `render`, which a router may call `to`, it becomes an `<a>` that leads nowhere, with the same words.
 * `role` is what it is to a screen reader then.
 */
export function withoutScript<Props extends object>(
  props: Props,
  role: string = nowhere.role,
): Props {
  const { href, render, ...rest } = props as LinkLike;
  // Most parts are no link.
  if (href === undefined && render === undefined) return props;
  const element = unwrapElement(render);
  const own = isValidElement<LinkLike>(element) ? element.props : {};
  if (![href, own.href, own.to, own.xlinkHref].some(runsScript)) return props;
  const words = own.children === undefined ? {} : { children: own.children };
  return {
    ...rest,
    onClick: undefined,
    render: createElement("a", { ...nowhere, role, ...words }),
  } as Props;
}
