import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Pager, PagerJump, type PagerProps, PagerRange, PagerSize } from "./pager.js";

const current = () => document.querySelector('[aria-current="page"]')?.textContent;
const button = (name: string) => screen.getByRole("button", { name });

/** A list whose page is on its way until it fails. */
function List(props: PagerProps) {
  const [asked, setAsked] = useState<number>();
  return (
    <>
      <Pager
        total={200}
        page={1}
        loading={asked !== undefined}
        onPageChange={setAsked}
        {...props}
      />
      <output>{asked}</output>
      <button type="button" onClick={() => setAsked(undefined)}>
        Fail
      </button>
    </>
  );
}

/** Stands in for a router's link. */
function RouterLink({ to, children, ...props }: { to: string; children?: ReactNode }) {
  return (
    <a {...props} href={to} data-router="">
      {children}
    </a>
  );
}

/** Goes there like the links of Next.js and React Router: unless the press was prevented. */
function GoingLink({
  to,
  onGo,
  onClick,
  ...props
}: ComponentProps<"a"> & { to: string; onGo: (to: string) => void }) {
  return (
    <a
      {...props}
      href={to}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onGo(to);
      }}
    />
  );
}

describe("Pager", () => {
  it("works its row out from the total", () => {
    render(<Pager total={236} defaultPage={4} />);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeTruthy();
    const numbers = [...document.querySelectorAll("[data-slot=pager-number]")];
    expect(numbers.map((item) => item.textContent)).toEqual(["1", "2", "3", "4", "5", "12"]);
    expect(current()).toBe("4");
    expect(button("Page 4").getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("More pages")).toBeTruthy();
  });

  it("goes to a page by its number and by the arrows", async () => {
    const onPageChange = vi.fn();
    render(<Pager total={236} defaultPage={4} onPageChange={onPageChange} />);
    await userEvent.click(button("Next"));
    expect(current()).toBe("5");
    await userEvent.click(button("Page 12"));
    expect(current()).toBe("12");
    await userEvent.click(button("Previous"));
    await userEvent.click(button("Page 11"));
    expect(onPageChange.mock.calls.map(([page]) => page)).toEqual([5, 12, 11]);
    expect(onPageChange.mock.calls[0]?.[1].reason).toBe("press");
  });

  it("stays on the app's page until the app changes it", async () => {
    const onPageChange = vi.fn();
    render(<Pager total={100} page={2} onPageChange={onPageChange} />);
    await userEvent.click(button("Next"));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(current()).toBe("2");
  });

  it("keeps the focus on an arrow that has no page to go to any more", async () => {
    const onPageChange = vi.fn();
    render(<Pager total={60} defaultPage={2} onPageChange={onPageChange} />);
    const next = button("Next");
    await userEvent.click(next);
    expect(document.activeElement).toBe(next);
    expect(next.getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(next);
    expect(onPageChange).toHaveBeenCalledTimes(1);
  });

  it("shows the last page when the present one is gone, and says so once", () => {
    const onPageChange = vi.fn();
    const pager = (total: number) => <Pager total={total} page={5} onPageChange={onPageChange} />;
    const { rerender } = render(pager(100));
    expect(onPageChange).not.toHaveBeenCalled();
    rerender(pager(70));
    rerender(pager(70));
    expect(current()).toBe("4");
    expect(onPageChange.mock.calls).toEqual([[4, { reason: "gone" }]]);
  });

  it("leaves the page alone while the list loads, and without an entry", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<Pager total={0} page={5} onPageChange={onPageChange} />);
    rerender(<Pager total={20} page={5} loading onPageChange={onPageChange} />);
    expect(onPageChange).not.toHaveBeenCalled();
    rerender(<Pager total={200} page={5} onPageChange={onPageChange} />);
    expect(onPageChange).not.toHaveBeenCalled();
    expect(current()).toBe("5");
  });

  it("says that there is nothing", () => {
    render(
      <Pager total={0}>
        <PagerRange />
      </Pager>,
    );
    expect(screen.getByText("0 results")).toBeTruthy();
    for (const name of ["Previous", "Next"]) {
      expect(button(name).getAttribute("aria-disabled")).toBe("true");
    }
  });

  it("can leave the buttons of a single page out", () => {
    const { container, rerender } = render(<Pager total={5} />);
    expect(button("Page 1")).toBeTruthy();
    rerender(<Pager total={5} hideSingle />);
    expect(container.childElementCount).toBe(0);
    rerender(
      <Pager total={5} hideSingle>
        <PagerRange />
      </Pager>,
    );
    expect(screen.getByText("1 to 5 of 5")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("has a next page for as long as hasNext says, where the end isn't known", async () => {
    const { rerender } = render(<Pager />);
    await userEvent.click(button("Next"));
    expect(document.querySelector("[data-slot=pager-position]")?.textContent).toContain("Page 2");
    rerender(<Pager hasNext={false} />);
    expect(button("Next").getAttribute("aria-disabled")).toBe("true");
  });

  it("marks what was pressed while it loads, and the last press counts", async () => {
    render(<List />);
    await userEvent.click(button("Page 2"));
    expect(current()).toBe("2");
    expect(screen.getByRole("navigation").getAttribute("aria-busy")).toBe("true");
    await userEvent.click(button("Page 3"));
    expect(current()).toBe("3");
    expect(document.querySelector("output")?.textContent).toBe("3");
    // The list didn't come: the page is still the first.
    await userEvent.click(button("Fail"));
    expect(current()).toBe("1");
  });

  it("doesn't run past an end that nobody knows while the next page is on its way", async () => {
    render(<List total={undefined} />);
    const asked = () => document.querySelector("output")?.textContent;
    await userEvent.click(button("Next"));
    await userEvent.click(button("Next"));
    expect(asked()).toBe("2");
    expect(document.activeElement).toBe(button("Next"));
    await userEvent.click(button("Previous"));
    expect(asked()).toBe("1");
  });

  it("marks no arrow when the list loads again by itself", async () => {
    const pager = (page: number, loading: boolean) => (
      <Pager variant="simple" page={page} loading={loading} />
    );
    const { rerender } = render(pager(1, false));
    const next = button("Next");
    const before = next.className;
    await userEvent.click(next);
    rerender(pager(1, true));
    expect(next.className).not.toBe(before);
    rerender(pager(2, false));
    rerender(pager(2, true));
    expect(next.className).toBe(before);
    expect(next.getAttribute("aria-disabled")).toBeNull();
  });

  it("draws no empty box for parts that aren't there", () => {
    const { container, rerender } = render(<Pager total={60}>{false}</Pager>);
    expect(container.querySelector("[data-slot=pager-parts]")).toBeNull();
    rerender(
      <Pager total={6} hideSingle>
        {null}
      </Pager>,
    );
    expect(container.childElementCount).toBe(0);
  });

  it("says the new page, but not the first", async () => {
    vi.useFakeTimers();
    try {
      render(<Pager total={236} />);
      const said = () => screen.getByRole("status").textContent;
      act(() => vi.advanceTimersByTime(1000));
      expect(said()).toBeFalsy();
      fireEvent.click(button("Next"));
      act(() => vi.advanceTimersByTime(1000));
      expect(said()).toContain("Page 2 of 12");
    } finally {
      vi.useRealTimers();
    }
  });

  it("is out of use altogether when disabled", async () => {
    const onPageChange = vi.fn();
    render(
      <Pager total={236} disabled onPageChange={onPageChange}>
        <PagerSize />
        <PagerJump />
      </Pager>,
    );
    await userEvent.click(button("Next"));
    await userEvent.click(button("Page 2"));
    expect(onPageChange).not.toHaveBeenCalled();
    expect((screen.getByRole("textbox") as HTMLInputElement).disabled).toBe(true);
  });

  it("writes in another language", () => {
    render(
      <Pager
        total={24_000}
        defaultPage={1100}
        locale="de"
        label="Seiten"
        labels={{ next: "Weiter", page: (page) => `Seite ${page}` }}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Seiten" })).toBeTruthy();
    expect(button("Seite 1.100").textContent).toBe("1.100");
    expect(button("Weiter")).toBeTruthy();
  });
});

describe("Pager with links", () => {
  const links = (props?: PagerProps) => (
    <Pager total={60} defaultPage={2} hrefFor={(page) => `#page-${page}`} {...props} />
  );

  it("has an address for each page", () => {
    render(links());
    expect(screen.getByRole("link", { name: "Page 3" }).getAttribute("href")).toBe("#page-3");
    expect(screen.getByRole("link", { name: "Previous" }).getAttribute("href")).toBe("#page-1");
  });

  it("leaves a press that opens another tab to the browser", () => {
    const onPageChange = vi.fn();
    render(links({ onPageChange }));
    const link = screen.getByRole("link", { name: "Page 3" });
    fireEvent.click(link, { ctrlKey: true });
    expect(onPageChange).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(onPageChange.mock.calls[0]?.[1].event).toBeInstanceOf(Event);
  });

  it("is a link without an address where there is no page", () => {
    render(links({ defaultPage: 3 }));
    const next = screen.getByRole("link", { name: "Next" });
    expect(next.hasAttribute("href")).toBe(false);
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(next.tabIndex).toBe(0);
  });

  it("draws them with the router's link", () => {
    render(
      links({
        renderLink: ({ href }) => <RouterLink to={href} />,
      }),
    );
    const link = screen.getByRole("link", { name: "Page 3" });
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(link.getAttribute("aria-current")).toBeNull();
    expect(link.textContent).toBe("3");
  });
});

describe("Pager with a router", () => {
  it("stays on the page when the app prevents it, as the router's link looks at that too", () => {
    const went = vi.fn();
    const pager = (onPageChange?: PagerProps["onPageChange"]) => (
      <Pager
        total={60}
        hrefFor={(page) => `#page-${page}`}
        renderLink={({ href }) => <GoingLink to={href} onGo={went} />}
        onPageChange={onPageChange}
      />
    );
    const { rerender } = render(pager((_, { event }) => event?.preventDefault()));
    fireEvent.click(screen.getByRole("link", { name: "Page 3" }));
    expect(went).not.toHaveBeenCalled();
    rerender(pager());
    fireEvent.click(screen.getByRole("link", { name: "Page 2" }));
    expect(went).toHaveBeenCalledWith("#page-2");
  });
});

describe("PagerRange", () => {
  it("stops at the last entry, and is silent without a total", () => {
    const { container, rerender } = render(
      <Pager total={312} page={16}>
        <PagerRange />
      </Pager>,
    );
    expect(screen.getByText("301 to 312 of 312")).toBeTruthy();
    rerender(
      <Pager pageCount={16} page={16}>
        <PagerRange />
      </Pager>,
    );
    expect(container.querySelector("[data-slot=pager-range]")).toBeNull();
  });

  it("belongs inside a Pager", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PagerRange />)).toThrow("<PagerRange> goes inside a <Pager>.");
    error.mockRestore();
  });
});

describe("PagerSize", () => {
  it("keeps the first visible entry in view", async () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    render(
      <Pager
        total={312}
        defaultPage={5}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      >
        <PagerRange />
        <PagerSize />
      </Pager>,
    );
    expect(screen.getByText("81 to 100 of 312")).toBeTruthy();
    await userEvent.click(screen.getByRole("combobox", { name: "Rows per page" }));
    await userEvent.click(await screen.findByRole("option", { name: "50" }));
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
    expect(onPageChange.mock.calls).toEqual([[2, { reason: "page-size" }]]);
    expect(screen.getByText("51 to 100 of 312")).toBeTruthy();
  });

  it("offers the present size too", async () => {
    render(
      <Pager total={312} pageSize={25}>
        <PagerSize options={[10, 50]} />
      </Pager>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Rows per page" }));
    const options = within(await screen.findByRole("listbox")).getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(["10", "25", "50"]);
  });
});

describe("PagerJump", () => {
  it("goes there with Enter, and never past the end", async () => {
    const onPageChange = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Pager total={236} onPageChange={onPageChange}>
          <PagerJump />
        </Pager>
      </form>,
    );
    const field = screen.getByRole("textbox", { name: "Go to page" }) as HTMLInputElement;
    await userEvent.type(field, "7{Enter}");
    expect(current()).toBe("7");
    expect(field.value).toBe("");
    await userEvent.type(field, "99{Enter}");
    expect(current()).toBe("12");
    expect(onPageChange.mock.calls.map(([, details]) => details.reason)).toEqual(["jump", "jump"]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("takes digits alone, those of Arabic and Chinese keyboards too", () => {
    render(
      <Pager total={236}>
        <PagerJump />
      </Pager>,
    );
    const field = screen.getByRole("textbox", { name: "Go to page" }) as HTMLInputElement;
    for (const [typed, value] of [
      ["1a.", "1"],
      ["٣", "3"],
      ["１２", "12"],
    ]) {
      fireEvent.change(field, { target: { value: typed } });
      expect(field.value).toBe(value);
    }
  });

  it("goes there with its button", async () => {
    render(
      <Pager total={236}>
        <PagerJump />
      </Pager>,
    );
    await userEvent.type(screen.getByRole("textbox", { name: "Go to page" }), "3");
    await userEvent.click(button("Go"));
    expect(current()).toBe("3");
  });
});
