import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { PrintArea, type PrintAreaProps, PrintButton } from "./print-area.js";

/** What the page is like while the dialog is open. */
let seen: { area: string | undefined; title: string; css: string }[];
let printed: ReturnType<typeof vi.fn>;
/** What a browser does while its dialog is open, before print() returns. */
let dialog: () => void;

const closed = () => window.dispatchEvent(new Event("afterprint"));

beforeEach(() => {
  seen = [];
  dialog = () => act(() => void closed());
  printed = vi.fn(() => {
    seen.push({
      area: document.querySelector("[data-glowyx-print=area]")?.id,
      title: document.title,
      css: [...document.querySelectorAll("style")].map((style) => style.textContent).join(),
    });
    dialog();
  });
  vi.stubGlobal("print", printed);
  // jsdom says that it is Safari.
  vi.spyOn(navigator, "vendor", "get").mockReturnValue("Google Inc.");
  document.title = "Shop";
});
afterEach(() => {
  act(() => void fireEvent.keyDown(document.body));
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Shop({ children, ...props }: Partial<PrintAreaProps> & { children?: ReactNode }) {
  return (
    <>
      <nav>Menu</nav>
      <PrintArea id="invoice" title="Invoice 2041" {...props}>
        <h2>Invoice 2041</h2>
      </PrintArea>
      <PrintButton for="invoice">Print the invoice</PrintButton>
      {children}
    </>
  );
}

/** An app with a use of its own for the keys. */
function ShopWithKeys({ onKeys }: { onKeys: () => void }) {
  useHotkey("mod+p", onKeys);
  return <Shop whole />;
}

const button = (name = "Print the invoice") => screen.getByRole("button", { name });

/** Presses a button, and waits until the dialog has been opened. */
async function press(name?: string) {
  await userEvent.click(button(name));
  await waitFor(() => expect(button(name)).not.toHaveAttribute("aria-busy"));
}

/** Presses Ctrl+P. Returns whether the browser is left to open a dialog of its own. */
async function pressKeys(on: Element = document.body): Promise<boolean> {
  let left = true;
  await act(async () => {
    left = fireEvent.keyDown(on, { key: "p", code: "KeyP", ctrlKey: true });
  });
  return left;
}

describe("PrintArea", () => {
  it("prints the area of the button under its title, and gives the page its own back", async () => {
    render(<Shop />, { wrapper: StrictMode });
    await press();
    expect(printed).toHaveBeenCalledTimes(1);
    expect(seen[0]).toMatchObject({ area: "invoice", title: "Invoice 2041" });
    expect(document.title).toBe("Shop");
    expect(document.querySelector("[data-glowyx-print]")).toBeNull();
  });

  it.each([
    [{}, "size: A4; margin: 15mm"],
    [{ paper: "letter" }, "size: letter; margin: 0.6in"],
    [{ paper: "label-a6" }, "size: 105mm 148mm; margin: 6mm"],
    [{ paper: "label-a6", margin: "0" }, "size: 105mm 148mm; margin: 0"],
  ] as const)("has its paper and margin: %o", async (props, css) => {
    render(<Shop {...props} />);
    await press();
    expect(seen[0]?.css).toContain(`@page { ${css} }`);
  });

  it("makes a receipt as long as what is on it", async () => {
    render(<Shop paper="receipt-80mm" />);
    await press();
    expect(seen[0]?.css).toMatch(/@page \{ size: 80mm \d+px; margin: 4mm \}/);
  });

  it("leaves the paper of one area alone when another is printed", async () => {
    render(
      <Shop>
        <PrintArea id="label" paper="label-a6">
          Returns desk
        </PrintArea>
        <PrintButton for="label">Print the label</PrintButton>
      </Shop>,
    );
    await press("Print the label");
    await press();
    expect(seen.map(({ area }) => area)).toEqual(["label", "invoice"]);
    expect(seen[0]?.css).toContain("size: 105mm");
    expect(seen[0]?.css).not.toContain("size: A4");
    expect(seen[1]?.css).toContain("size: A4");
    expect(seen[1]?.css).not.toContain("size: 105mm");
  });

  it("tells once that the dialog has closed, and not before", async () => {
    const onAfterPrint = vi.fn();
    dialog = () => expect(onAfterPrint).not.toHaveBeenCalled();
    render(<Shop onAfterPrint={onAfterPrint} />);
    await press();
    expect(printed).toHaveBeenCalledTimes(1);
    expect(onAfterPrint).not.toHaveBeenCalled();
    act(() => void closed());
    await waitFor(() => expect(onAfterPrint).toHaveBeenCalledTimes(1));
    dialog = () => act(() => void closed());
    await press();
    await waitFor(() => expect(onAfterPrint).toHaveBeenCalledTimes(2));
  });

  it("gives back the focus that the print has taken", async () => {
    const user = userEvent.setup();
    // On paper the button is gone, and a browser takes the focus from what is gone.
    dialog = () => {
      act(() => (document.activeElement as HTMLElement).blur());
      act(() => void closed());
    };
    render(<Shop />);
    await user.tab();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(printed).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(button()).toBe(document.activeElement));
  });

  it("takes className, ref, render and the props of its element", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <PrintArea
        ref={ref}
        id="receipt"
        title="Receipt 7"
        render={<section aria-label="Receipt" />}
        className="mt-4"
      >
        Total £12
      </PrintArea>,
    );
    const area = screen.getByRole("region", { name: "Receipt" });
    expect(ref.current).toBe(area);
    expect(area).toHaveClass("mt-4");
    expect(area).toHaveAttribute("data-paper", "a4");
    // It is the name of a file, not a tooltip.
    expect(area).not.toHaveAttribute("title");
    await expectNoA11yViolations(container);
  });

  it("is drawn by a server", () => {
    expect(renderToString(<Shop />)).toContain("Invoice 2041</h2>");
  });
});

describe("Ctrl+P", () => {
  it("prints the one area of the page, once while the keys are held", async () => {
    render(<Shop paper="letter" />);
    dialog = () => {};
    await act(async () => {
      expect(fireEvent.keyDown(document.body, { key: "p", ctrlKey: true })).toBe(false);
      const held = { key: "p", ctrlKey: true, repeat: true };
      expect(fireEvent.keyDown(document.body, held)).toBe(false);
    });
    await waitFor(() => expect(printed).toHaveBeenCalledTimes(1));
    expect(seen[0]).toMatchObject({ area: "invoice", title: "Invoice 2041" });
    expect(seen[0]?.css).toContain("size: letter");
  });

  it("is left to the browser with whole", async () => {
    render(<Shop whole />);
    expect(await pressKeys()).toBe(true);
    expect(printed).not.toHaveBeenCalled();
  });

  it("is left to the browser with several areas, until one is left", async () => {
    const { rerender } = render(
      <Shop>
        <PrintArea id="label">Returns desk</PrintArea>
      </Shop>,
    );
    expect(await pressKeys()).toBe(true);
    expect(printed).not.toHaveBeenCalled();
    rerender(<Shop />);
    expect(await pressKeys()).toBe(false);
    await waitFor(() => expect(seen[0]?.area).toBe("invoice"));
  });

  it("doesn't count an area in a part of the page that is closed", async () => {
    render(
      <>
        <Shop />
        <div style={{ display: "none" }}>
          <PrintArea id="label">Returns desk</PrintArea>
        </div>
      </>,
    );
    expect(await pressKeys()).toBe(false);
    await waitFor(() => expect(seen[0]?.area).toBe("invoice"));
  });

  it("prints an area that is only for paper", async () => {
    render(<Shop style={{ display: "none" }} />);
    expect(await pressKeys()).toBe(false);
    await waitFor(() => expect(seen[0]?.area).toBe("invoice"));
  });

  it("works from a field too", async () => {
    render(
      <Shop>
        <input aria-label="Note" />
      </Shop>,
    );
    expect(await pressKeys(screen.getByLabelText("Note"))).toBe(false);
    await waitFor(() => expect(printed).toHaveBeenCalledTimes(1));
  });

  it("is the browser's again when the area has gone", async () => {
    const { unmount } = render(<Shop />);
    unmount();
    expect(await pressKeys()).toBe(true);
  });
});

describe("Ctrl+P of the app", () => {
  it("goes on working beside an area with whole", async () => {
    const onKeys = vi.fn();
    render(<ShopWithKeys onKeys={onKeys} />);
    expect(await pressKeys()).toBe(false);
    expect(onKeys).toHaveBeenCalledTimes(1);
    expect(printed).not.toHaveBeenCalled();
  });
});

describe("PrintButton", () => {
  it('says "Print", with an icon that is hidden from screen readers', () => {
    const { rerender } = render(<PrintButton for="invoice" />);
    expect(button("Print").querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    rerender(<PrintButton for="invoice" icon={null} />);
    expect(button("Print").querySelector("svg")).toBeNull();
  });

  it("works while pictures are on their way, and prints once", async () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
    render(
      <>
        <PrintArea id="label">
          <img alt="Returns desk" src="/map.png" />
        </PrintArea>
        <PrintButton for="label" />
      </>,
    );
    await userEvent.click(button("Print"));
    expect(button("Print")).toHaveAttribute("aria-busy", "true");
    await userEvent.click(button("Print"));
    expect(printed).not.toHaveBeenCalled();
    await act(async () => void fireEvent.load(screen.getByRole("img")));
    await waitFor(() => expect(printed).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(button("Print")).not.toHaveAttribute("aria-busy"));
  });

  it("isn't busy any more once the dialog is open, where a browser doesn't say when it closes", async () => {
    dialog = () => {};
    render(<Shop />);
    await press();
    expect(printed).toHaveBeenCalledTimes(1);
    expect(document.querySelector("[data-glowyx-print]")).not.toBeNull();
  });

  it("lets a click handler stop it", async () => {
    render(
      <>
        <PrintArea id="label">Returns desk</PrintArea>
        <PrintButton for="label" onClick={(event) => event.preventDefault()} />
      </>,
    );
    await press("Print");
    expect(printed).not.toHaveBeenCalled();
  });

  it("says in development when there is no such area", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<PrintButton for="nothing" />);
    await press("Print");
    expect(printed).not.toHaveBeenCalled();
    expect(warn.mock.calls).toEqual([[expect.stringContaining('id="nothing"')]]);
  });
});
