// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterDocs } from "./site-footer-docs";
import * as data from "./site-footer-docs-data";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const { labels } = data;

testSectionContract(SiteFooterDocs, {
  landmark: "contentinfo",
  level: 0,
  looks: [{ previous: null }, { next: null, variant: "muted" }],
  optional: {
    previous: null,
    next: null,
    question: false,
    edit: null,
    changed: null,
    links: [],
    version: null,
  },
  data,
  // Said once somebody has answered.
  later: [
    labels.missing,
    labels.reader,
    labels.send,
    labels.thanks,
    labels.failed,
    labels.retry,
    labels.saidYes,
    labels.saidNo,
    labels.change,
  ],
});

describe("the two links", () => {
  it("say where they lead and in which direction", () => {
    render(<SiteFooterDocs />);
    const pages = within(screen.getByRole("navigation", { name: "Pages" }));
    expect(
      pages.getByRole("link", { name: /^Previous:\s*How a document is stored$/ }),
    ).toBeDefined();
    expect(pages.getByRole("link", { name: /^Next:\s*Comments and suggestions$/ })).toBeDefined();
  });

  it("are none on a page that stands alone", () => {
    render(<SiteFooterDocs previous={null} next={null} />);
    expect(screen.queryByRole("navigation", { name: "Pages" })).toBeNull();
  });
});

describe("the question", () => {
  const no = () => screen.getByRole("radio", { name: "No" });

  it("asks what was missing after a No, and only then", async () => {
    render(<SiteFooterDocs path="/docs/first" />);
    fireEvent.click(screen.getByRole("radio", { name: "Yes" }));
    expect(await screen.findAllByText(labels.thanks)).not.toHaveLength(0);
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(no());
    expect(await screen.findByRole("textbox")).toBeDefined();
  });

  it("is remembered for the page, and may be answered anew", async () => {
    const first = render(<SiteFooterDocs path="/docs/a" />);
    fireEvent.click(no());
    await waitFor(() => expect(localStorage.getItem("helped:/docs/a")).toContain("false"));
    // It stays as it is until the page is left.
    expect(screen.queryByText(labels.saidNo)).toBeNull();
    first.unmount();

    const second = render(<SiteFooterDocs path="/docs/a" />);
    expect(screen.getByText(labels.saidNo)).toBeDefined();
    expect(screen.queryByRole("radio")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: labels.change }));
    expect(no().getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement?.getAttribute("role")).toBe("radio");
    const id = JSON.parse(localStorage.getItem("helped:/docs/a") ?? "").value.id;
    fireEvent.click(screen.getByRole("radio", { name: "Yes" }));
    await waitFor(() => expect(localStorage.getItem("helped:/docs/a")).toContain("true"));
    // The same one, so that the new answer takes the old one's place.
    expect(localStorage.getItem("helped:/docs/a")).toContain(id);
    second.unmount();

    render(<SiteFooterDocs path="/docs/b" />);
    expect(no().getAttribute("aria-checked")).toBe("false");
  });
});

it("has the day of the text in the language of the page", () => {
  render(<SiteFooterDocs changed="2026-11-30" locale="de" />);
  const day = screen.getByText("30. November 2026");
  expect(day.getAttribute("datetime")).toBe("2026-11-30");
});
