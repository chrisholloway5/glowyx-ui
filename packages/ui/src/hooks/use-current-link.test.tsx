import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate, setReducedMotion } from "../../test/observers.js";
import {
  type CurrentLinks,
  type LinkPlace,
  useCurrentLink,
  useCurrentLinks,
} from "./use-current-link.js";

function Place({ links, ...place }: LinkPlace & { links?: CurrentLinks }) {
  const { isCurrent, mark } = useCurrentLink(links as CurrentLinks, place);
  return (
    <a href={place.href} aria-current={isCurrent ? "page" : undefined}>
      {place.href}
      <i ref={mark} data-testid={place.href} />
    </a>
  );
}

/** Gives its links to a function, as a component gives them through a context. */
function Group({
  path,
  written = null,
  children,
}: {
  path: string | null;
  /** What the hook gets to read. */
  written?: ReactNode;
  children: (links: CurrentLinks) => ReactNode;
}) {
  return <nav>{children(useCurrentLinks(path, written))}</nav>;
}

const current = () =>
  screen.queryAllByRole("link", { current: "page" }).map((link) => link.getAttribute("href"));

const three = (links: CurrentLinks) => (
  <>
    <Place links={links} href="/" />
    <Place links={links} href="/docs" />
    <Place links={links} href="/docs/start" />
  </>
);

describe("useCurrentLink", () => {
  it("lets the longest address that fits win, whichever comes first", () => {
    const { rerender } = render(<Group path="/docs/start/here">{three}</Group>);
    expect(current()).toEqual(["/docs/start"]);
    rerender(<Group path="/docs/other">{three}</Group>);
    expect(current()).toEqual(["/docs"]);
    rerender(<Group path="/">{three}</Group>);
    expect(current()).toEqual(["/"]);
    rerender(<Group path={null}>{three}</Group>);
    expect(current()).toEqual([]);
  });

  it("chooses again when the current link goes away", () => {
    const { rerender } = render(<Group path="/docs/start">{three}</Group>);
    rerender(<Group path="/docs/start">{(links) => <Place links={links} href="/docs" />}</Group>);
    expect(current()).toEqual(["/docs"]);
  });

  it("goes by what a link says of itself before its address", () => {
    render(
      <Group path="/docs/start">
        {(links) => (
          <>
            <Place links={links} href="/away" current />
            <Place links={links} href="/docs/start" />
            <Place links={links} href="/docs" match="exact" />
          </>
        )}
      </Group>,
    );
    expect(current()).toEqual(["/away"]);
  });

  it("marks one in a server's HTML, read from the children and their fragments", () => {
    const written = (
      <>
        <Place href="/docs" />
        <Place href="/docs/start" />
      </>
    );
    const html = renderToString(
      <Group path="/docs/start" written={written}>
        {three}
      </Group>,
    );
    expect(html.match(/aria-current/g)).toHaveLength(1);
    expect(html).toContain('href="/docs/start" aria-current="page"');
  });

  it("slides the mark over from the last link, and not with reduced motion", () => {
    const animations = recordAnimate();
    const { rerender } = render(<Group path="/docs">{three}</Group>);
    expect(animations).toHaveLength(0);
    rerender(<Group path="/docs/start">{three}</Group>);
    expect(animations).toHaveLength(1);
    setReducedMotion(true);
    rerender(<Group path="/">{three}</Group>);
    expect(animations).toHaveLength(1);
  });
});
