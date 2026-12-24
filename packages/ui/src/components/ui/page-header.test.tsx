import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, type FormEvent, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderMedia,
  PageHeaderMeta,
  PageHeaderNav,
  PageHeaderTitle,
  PageHeaderTop,
} from "./page-header.js";

const Router = (props: ComponentProps<"a">) => <a data-router="" {...props} />;

/** One child that draws two actions and holds a state. */
const Two = () => {
  const [asks, setAsks] = useState(false);
  return (
    <>
      <PageHeaderAction>Copy</PageHeaderAction>
      <PageHeaderAction onClick={() => setAsks(true)} aria-label="Delete this page">
        Delete
      </PageHeaderAction>
      {asks && <p>Really?</p>}
    </>
  );
};

describe("PageHeader", () => {
  it("is a header with one heading, read in the order of the code", async () => {
    const { container } = render(
      <main>
        <PageHeader>
          <PageHeaderTop>Projects</PageHeaderTop>
          <PageHeaderMedia>IM</PageHeaderMedia>
          <PageHeaderTitle>Harbour</PageHeaderTitle>
          <PageHeaderDescription>A footbridge</PageHeaderDescription>
          <PageHeaderMeta>May</PageHeaderMeta>
          <PageHeaderActions>
            <PageHeaderAction>Share</PageHeaderAction>
          </PageHeaderActions>
          <PageHeaderNav>Tabs</PageHeaderNav>
        </PageHeader>
      </main>,
    );
    expect(screen.getAllByRole("heading")).toEqual([
      screen.getByRole("heading", { level: 1, name: "Harbour" }),
    ]);
    const parts = [...container.querySelectorAll("[data-slot=page-header-inner] > *")];
    expect(parts.map((part) => (part as HTMLElement).dataset.slot?.slice(12))).toEqual([
      "top",
      "media",
      "title",
      "description",
      "meta",
      "actions",
      "nav",
    ]);
    await expectNoA11yViolations(container);
  });

  it("takes the level of the heading, and className and props on every part", () => {
    render(
      <PageHeader className="mine" id="head">
        <PageHeaderTitle headingLevel={3} id="name" className="big">
          Invoices
        </PageHeaderTitle>
      </PageHeader>,
    );
    const title = screen.getByRole("heading", { level: 3, name: "Invoices" });
    expect(title).toHaveClass("big");
    expect(title.id).toBe("name");
    expect(title.closest("header")).toHaveClass("mine");
  });

  it("hides the picture from screen readers unless it has a name", () => {
    const { rerender } = render(<PageHeaderMedia>IM</PageHeaderMedia>);
    expect(screen.getByText("IM")).toHaveAttribute("aria-hidden", "true");
    rerender(<PageHeaderMedia label="Ilse at her desk">IM</PageHeaderMedia>);
    expect(screen.getByRole("img", { name: "Ilse at her desk" })).not.toHaveAttribute(
      "aria-hidden",
    );
  });

  it("keeps a named heading while the words are loading", () => {
    render(
      <PageHeaderTitle loading loadingLabel="Laden">
        Harbour
      </PageHeaderTitle>,
    );
    expect(screen.getByRole("heading", { name: "Laden" })).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Harbour")).toBeNull();
  });

  it("draws the whole header on a server, without the small bar", () => {
    const html = renderToString(
      <PageHeader condense>
        <PageHeaderTitle>Harbour</PageHeaderTitle>
        <PageHeaderActions>
          <PageHeaderAction>Share</PageHeaderAction>
        </PageHeaderActions>
      </PageHeader>,
    );
    expect(html.match(/Harbour/g)).toHaveLength(1);
    expect(html).not.toContain("page-header-bar");
  });
});

describe("PageHeaderAction", () => {
  it("is a button, a link with href, and your router's link with render", async () => {
    const onClick = vi.fn();
    render(
      <PageHeaderActions>
        <PageHeaderAction onClick={onClick}>Share</PageHeaderAction>
        <PageHeaderAction href="/edit">Edit</PageHeaderAction>
        <PageHeaderAction href="/copy" render={<Router />}>
          Copy
        </PageHeaderAction>
        <PageHeaderAction href="/gone" disabled>
          Gone
        </PageHeaderAction>
      </PageHeaderActions>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/edit");
    expect(screen.getByRole("link", { name: "Copy" })).toHaveAttribute("data-router");
    // A link that leads nowhere for now is a button that is out of use.
    expect(screen.getByRole("button", { name: "Gone" })).toBeDisabled();
  });

  it("works in a page without a header around it", () => {
    render(<PageHeaderAction loading>Save</PageHeaderAction>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("aria-busy", "true");
  });

  it("puts what has no room into the menu, and never the main one or a stranger", async () => {
    const onArchive = vi.fn();
    render(
      <PageHeader>
        {/* What the stylesheet does in a narrow header. */}
        <style>{"[data-action=other]{display:none}"}</style>
        <PageHeaderActions overflow="menu" moreLabel="Meer">
          <>
            <PageHeaderAction href="/share" id="share">
              Share
            </PageHeaderAction>
            <PageHeaderAction variant="destructive" onClick={onArchive}>
              Archive
            </PageHeaderAction>
          </>
          <button type="button">Stranger</button>
          <PageHeaderAction main>Edit</PageHeaderAction>
        </PageHeaderActions>
      </PageHeader>,
    );
    await userEvent.click(screen.getByLabelText("Meer"));
    const entries = await screen.findAllByRole("menuitem");
    expect(entries.map((entry) => entry.textContent)).toEqual(["Share", "Archive"]);
    expect(entries[0]).toHaveAttribute("href", "/share");
    expect(document.querySelectorAll("#share")).toHaveLength(1);
    await userEvent.click(entries[1] as HTMLElement);
    expect(onArchive).toHaveBeenCalledOnce();
  });

  it("does from the menu what the button does: submits a form, opens what stands around it", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form id="settings" onSubmit={onSubmit}>
        <style>{"[data-action=other]{display:none}"}</style>
        <PageHeaderActions overflow="menu">
          <PageHeaderAction type="submit" form="settings">
            Save
          </PageHeaderAction>
          <Two />
        </PageHeaderActions>
      </form>,
    );
    await userEvent.click(screen.getByLabelText("More actions"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await userEvent.click(screen.getByLabelText("More actions"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete this page" }));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(screen.getByText("Really?")).toBeInTheDocument();
  });

  it("takes actions out of several fragments", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <PageHeaderActions>
        <>
          <PageHeaderAction>Share</PageHeaderAction>
          <PageHeaderAction>Copy</PageHeaderAction>
        </>
        <PageHeaderAction>Archive</PageHeaderAction>
        <>
          <PageHeaderAction>Edit</PageHeaderAction>
        </>
      </PageHeaderActions>,
    );
    expect(screen.getAllByRole("button").map((each) => each.textContent)).toEqual([
      "Share",
      "Copy",
      "Archive",
      "Edit",
    ]);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
