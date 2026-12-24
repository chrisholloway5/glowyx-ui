import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, StrictMode, useState } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { toneChipOnSolid, toneSurfaces } from "../../lib/tone-styles.js";
import { Alert, AlertDescription, AlertTitle } from "./alert.js";
import {
  AlertActions,
  AlertClose,
  DismissibleAlert,
  type DismissibleAlertProps,
} from "./alert-actions.js";
import { Button } from "./button.js";

const statuses = ["default", "info", "success", "warning", "error"] as const;

function Invoice({ children, ...props }: DismissibleAlertProps) {
  return (
    <DismissibleAlert {...props}>
      <AlertTitle>Invoice overdue</AlertTitle>
      <AlertDescription>It was due on 3 May.</AlertDescription>
      {children}
      <AlertClose />
    </DismissibleAlert>
  );
}

const between = (alert: ReactNode) => (
  <div>
    <button type="button">Before</button>
    {alert}
    <button type="button">After</button>
  </div>
);

describe("Alert's looks", () => {
  it("without the new props, are what they were", () => {
    const html = renderToStaticMarkup(
      <Alert variant="info">
        <AlertTitle>Title</AlertTitle>
      </Alert>,
    );
    expect(html).not.toMatch(/data-(appearance|size)/);
    render(<Alert variant="info">Text</Alert>);
    const alert = screen.getByRole("status");
    expect(alert.getAttributeNames().sort()).toEqual([
      "class",
      "data-slot",
      "data-variant",
      "role",
    ]);
    expect(defaultClasses(alert)).toEqual(
      expect.arrayContaining(["border", "border-border", "bg-card", "p-4", "text-sm"]),
    );
  });

  it.each(statuses)("soft and solid use the shared surfaces (%s)", (variant) => {
    const { rerender } = render(
      <Alert variant={variant} role="status" appearance="soft">
        Text
      </Alert>,
    );
    const alert = screen.getByRole("status");
    expect(alert).toHaveClass(...toneSurfaces.soft[variant].split(" "));
    expect(alert).not.toHaveClass("bg-card");
    rerender(
      <Alert variant={variant} role="status" appearance="solid" icon={<b />}>
        Text
      </Alert>,
    );
    expect(alert).toHaveClass(...toneSurfaces.solid[variant].split(" "));
    expect(alert.querySelector("[data-slot=alert-icon]")).toHaveClass(
      ...toneChipOnSolid[variant].split(" "),
    );
  });
});

describe("AlertActions", () => {
  it("says where it stands, for the Alert to lay its text out", () => {
    const { rerender } = render(<AlertActions data-testid="row" />);
    expect(screen.getByTestId("row")).toHaveAttribute("data-side", "bottom");
    rerender(<AlertActions data-testid="row" side="end" className="gap-4" />);
    expect(screen.getByTestId("row")).toHaveAttribute("data-side", "end");
    expect(screen.getByTestId("row")).toHaveClass("gap-4");
    expect(screen.getByTestId("row")).not.toHaveClass("gap-2");
  });
});

describe("DismissibleAlert", () => {
  afterEach(() => vi.restoreAllMocks());

  it("goes when its close button is pressed, with no handler", async () => {
    render(<Invoice variant="error" />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("starts closed with defaultOpen={false}", () => {
    render(<Invoice defaultOpen={false} />);
    expect(document.querySelector("[data-slot=alert]")).toBeNull();
  });

  it("has its close button last, after the other buttons", () => {
    render(
      <Invoice>
        <AlertActions>
          <Button>Pay now</Button>
          <Button>Details</Button>
        </AlertActions>
      </Invoice>,
    );
    const names = screen
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label") ?? b.textContent);
    expect(names).toEqual(["Pay now", "Details", "Dismiss"]);
  });

  it("does what the caller says while it is controlled", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Invoice open onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "close-press", event: expect.any(MouseEvent) }),
    );
    expect(screen.getByRole("status")).toBeInTheDocument();

    rerender(<Invoice open={false} onOpenChange={onOpenChange} />);
    expect(screen.queryByRole("status")).toBeNull();
    // A new element: a screen reader reads a live region that comes into the page.
    rerender(<Invoice open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("stays when onOpenChange cancels, or onClick prevents the press", async () => {
    render(
      <>
        <Invoice onOpenChange={(_, details) => details.cancel()} />
        <DismissibleAlert>
          <AlertClose label="Not yet" onClick={(event) => event.preventDefault()} />
        </DismissibleAlert>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await userEvent.click(screen.getByRole("button", { name: "Not yet" }));
    expect(screen.getAllByRole("status")).toHaveLength(2);
  });

  it.each(["{Enter}", " "])("closed with %j, leaves the focus on the next control", async (key) => {
    render(between(<Invoice />));
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Dismiss" })).toHaveFocus();
    await userEvent.keyboard(key);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("with nothing after it, goes to the control before, or to the nearest box that takes focus", async () => {
    const { unmount } = render(
      <>
        <button type="button">Before</button>
        <Invoice />
        <button type="button" disabled>
          Off
        </button>
        <a href="/x" tabIndex={-1}>
          Skipped
        </a>
      </>,
    );
    screen.getByRole("button", { name: "Dismiss" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
    unmount();

    render(
      <main tabIndex={-1}>
        <Invoice />
      </main>,
    );
    screen.getByRole("button", { name: "Dismiss" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("doesn't take the focus out of the dialog it is in", async () => {
    render(
      <>
        <div role="dialog" aria-label="Pay">
          <button type="button">Pay</button>
          <Invoice />
        </div>
        <button type="button">Behind</button>
      </>,
    );
    screen.getByRole("button", { name: "Dismiss" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Pay" })).toHaveFocus();
  });

  it("leaves a focus alone that is somewhere else", () => {
    const { rerender } = render(between(<Invoice open />));
    screen.getByRole("button", { name: "Before" }).focus();
    rerender(between(<Invoice open={false} />));
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
  });

  describe("while it folds", () => {
    function withAnimations() {
      const folding = { onfinish: null as (() => void) | null, cancel: vi.fn() };
      const animate = vi.fn(() => folding);
      Object.defineProperty(HTMLElement.prototype, "animate", {
        configurable: true,
        value: animate,
      });
      return { folding, animate };
    }
    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, "animate");
    });

    it("stays until the end, and hears one press", async () => {
      const { folding, animate } = withAnimations();
      const onOpenChange = vi.fn();
      render(
        <StrictMode>
          <Invoice onOpenChange={onOpenChange} />
        </StrictMode>,
      );
      const close = screen.getByRole("button", { name: "Dismiss" });
      await userEvent.click(close);
      act(() => close.click());
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(animate).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("status")).toBeInTheDocument();
      act(() => folding.onfinish?.());
      expect(screen.queryByRole("status")).toBeNull();
    });

    it("opens again from where it is, and stops when it is unmounted", () => {
      const { folding } = withAnimations();
      const { rerender, unmount } = render(<Invoice open />);
      rerender(<Invoice open={false} />);
      const alert = screen.getByRole("status");
      expect(alert.style.overflow).toBe("hidden");
      rerender(<Invoice open />);
      expect(screen.getByRole("status")).toBe(alert);
      expect(folding.cancel).toHaveBeenCalledTimes(1);
      expect(alert.style.overflow).toBe("");
      rerender(<Invoice open={false} />);
      unmount();
      expect(folding.cancel).toHaveBeenCalledTimes(2);
    });

    it("goes at once with reduced motion", () => {
      const { animate } = withAnimations();
      vi.stubGlobal("matchMedia", () => ({
        matches: true,
        addEventListener() {},
        removeEventListener() {},
      }));
      const { rerender } = render(<Invoice open />);
      rerender(<Invoice open={false} />);
      expect(screen.queryByRole("status")).toBeNull();
      expect(animate).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });
  });

  it("forwards refs of both kinds, and lets go of them when it closes", async () => {
    const object = createRef<HTMLDivElement>();
    const called = vi.fn();
    render(
      <>
        <DismissibleAlert ref={object}>
          <AlertClose label="First" />
        </DismissibleAlert>
        <DismissibleAlert ref={called}>
          <AlertClose label="Second" />
        </DismissibleAlert>
      </>,
    );
    const [first, second] = screen.getAllByRole("status");
    expect(object.current).toBe(first);
    expect(called).toHaveBeenCalledWith(second);
    await userEvent.click(screen.getByRole("button", { name: "First" }));
    expect(object.current).toBeNull();
  });

  it("can come back from a button elsewhere", async () => {
    render(<Undo />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await userEvent.click(screen.getByRole("button", { name: "Show again" }));
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("says what is missing round a stray AlertClose", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <Alert>
          <AlertClose />
        </Alert>,
      ),
    ).toThrow("put it inside a DismissibleAlert");
  });

  it("server-renders, open and closed", () => {
    expect(renderToString(<Invoice />)).toContain("Invoice overdue");
    expect(renderToString(<Invoice open={false} />)).toBe("");
  });

  it("has no axe violations", async () => {
    render(
      <Invoice variant="warning" appearance="solid">
        <AlertActions side="end">
          <Button variant="outline">Pay now</Button>
        </AlertActions>
      </Invoice>,
    );
    await expectNoA11yViolations(document.body);
  });
});

function Undo() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Invoice open={open} onOpenChange={setOpen} />
      <button type="button" onClick={() => setOpen(true)}>
        Show again
      </button>
    </>
  );
}
