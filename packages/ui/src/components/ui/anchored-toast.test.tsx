import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import {
  AnchoredToaster,
  type AnchoredToastOptions,
  type UseAnchoredToastOptions,
  useAnchoredToast,
} from "./anchored-toast.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Toaster, toast } from "./toast.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

interface CopyProps extends UseAnchoredToastOptions {
  message?: string;
  options?: AnchoredToastOptions;
  name?: string;
  onPress?: () => void;
}

function Copy({ message = "Copied", options, name = "Copy", onPress, ...hook }: CopyProps) {
  const { anchorRef, show } = useAnchoredToast<HTMLButtonElement>(hook);
  return (
    <button
      ref={anchorRef}
      type="button"
      onClick={() => {
        onPress?.();
        show(message, options);
      }}
    >
      {name}
    </button>
  );
}

function Rows() {
  const { show } = useAnchoredToast();
  return ["Ada", "Ben"].map((name) => (
    <button
      key={name}
      type="button"
      onClick={(event) => show(`${name} copied`, { anchor: event.currentTarget })}
    >
      {name}
    </button>
  ));
}

const seen = new Set<unknown>();
function Probe() {
  const value = useAnchoredToast();
  seen.add(value).add(value.show).add(value.anchorRef);
  return null;
}

function Lost() {
  const { show } = useAnchoredToast();
  return (
    <button type="button" onClick={() => show("Copied")}>
      Lost
    </button>
  );
}

function WithTooltip() {
  const { anchorRef, show } = useAnchoredToast<HTMLButtonElement>();
  return (
    <Tooltip>
      <TooltipTrigger ref={anchorRef} closeOnClick={false} onClick={() => show("Copied")}>
        Copy
      </TooltipTrigger>
      <TooltipContent>Copy the link</TooltipContent>
    </Tooltip>
  );
}

const pills = () => [...document.querySelectorAll<HTMLElement>("[data-slot=anchored-toast]")];
const pill = () => pills()[0] as HTMLElement;
const press = (name = "Copy") => act(() => screen.getByRole("button", { name }).click());

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
// The toasts are module state: nothing may carry over between tests.
afterEach(async () => {
  await passTime(5000);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useAnchoredToast", () => {
  it("shows a word at the button for a moment", async () => {
    render(
      <>
        <Copy />
        <AnchoredToaster />
      </>,
    );
    expect(pills()).toHaveLength(0);
    press();
    expect(pill()).toHaveTextContent("Copied");
    await passTime(1400);
    expect(pills()).toHaveLength(1);
    await passTime(400);
    expect(pills()).toHaveLength(0);
  });

  it("replaces the last one at the same button, and starts its time again", async () => {
    render(
      <>
        <Copy options={{ tone: "success" }} />
        <AnchoredToaster />
      </>,
    );
    press();
    const tick = pill().querySelector("svg");
    await passTime(1000);
    press();
    expect(pills()).toHaveLength(1);
    // A new line to draw, so that the second press is seen too.
    expect(pill().querySelector("svg")).not.toBe(tick);
    await passTime(1000);
    expect(pills()).toHaveLength(1);
    await passTime(800);
    expect(pills()).toHaveLength(0);
  });

  it("keeps an error for four seconds", async () => {
    render(
      <>
        <Copy message="Not copied" options={{ tone: "error" }} />
        <AnchoredToaster />
      </>,
    );
    press();
    expect(pill()).toHaveAttribute("data-tone", "error");
    await passTime(3800);
    expect(pills()).toHaveLength(1);
    await passTime(500);
    expect(pills()).toHaveLength(0);
  });

  it("stays as long as the hook, or one call, says", async () => {
    render(
      <>
        <Copy timeout={3000} />
        <Copy name="Quick" timeout={3000} options={{ timeout: 500 }} />
        <AnchoredToaster />
      </>,
    );
    press();
    press("Quick");
    expect(pills()).toHaveLength(2);
    await passTime(800);
    expect(pills()).toHaveLength(1);
    await passTime(1800);
    expect(pills()).toHaveLength(1);
    await passTime(800);
    expect(pills()).toHaveLength(0);
  });

  it("draws a tick or a cross by its tone, another icon, or none", () => {
    render(
      <>
        <Copy name="plain" />
        <Copy name="good" options={{ tone: "success" }} />
        <AnchoredToaster />
      </>,
    );
    press("plain");
    expect(pill().querySelector("svg")).toBeNull();
    press("good");
    expect(document.querySelector(".lucide-check")).not.toBeNull();
  });

  it("takes an icon in place of its own, and leaves it out with false", () => {
    render(
      <>
        <Copy name="bad" options={{ tone: "error" }} />
        <Copy name="star" options={{ tone: "success", icon: <b>*</b> }} />
        <Copy name="none" options={{ tone: "success", icon: false }} />
        <AnchoredToaster />
      </>,
    );
    press("bad");
    press("star");
    press("none");
    expect(document.querySelectorAll(".lucide-x")).toHaveLength(1);
    expect(document.querySelectorAll(".lucide-check")).toHaveLength(0);
    expect(document.querySelectorAll("[data-slot=anchored-toast-icon]")).toHaveLength(2);
    expect(screen.getByText("*")).toBeInTheDocument();
  });

  it("stands beside the element a call names", () => {
    render(
      <>
        <Rows />
        <AnchoredToaster />
      </>,
    );
    press("Ada");
    press("Ben");
    expect(pills().map((one) => one.textContent)).toEqual(["Ben copied", "Ada copied"]);
  });

  it("goes when its button leaves the page", async () => {
    const page = (there: boolean) => (
      <>
        {there && <Copy />}
        <AnchoredToaster />
      </>
    );
    const { rerender } = render(page(true));
    press();
    rerender(page(false));
    await passTime(0);
    // Not where it would fade, in the corner of the page.
    for (const one of document.querySelectorAll("[data-slot=anchored-toast-positioner]")) {
      expect(one).toHaveClass("invisible");
    }
    await passTime(300);
    expect(pills()).toHaveLength(0);
  });

  it("keeps its toast when the button renders again", async () => {
    const page = (name: string) => (
      <StrictMode>
        <Copy name={name} />
        <AnchoredToaster />
      </StrictMode>
    );
    const { rerender } = render(page("Copy"));
    press();
    rerender(page("Copied it"));
    await passTime(500);
    expect(pills()).toHaveLength(1);
  });

  it("gives back the same functions at every render", () => {
    const { rerender } = render(<Probe />);
    rerender(<Probe />);
    expect(seen.size).toBe(3);
  });

  it("warns about a message that is too long, and one without a button", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <Lost />
        <Copy message="This message is much too long to be read beside a button" />
        <AnchoredToaster />
      </>,
    );
    press("Lost");
    expect(warn).toHaveBeenLastCalledWith(expect.stringContaining("no button to stand beside"));
    expect(pills()).toHaveLength(0);
    press();
    expect(warn).toHaveBeenLastCalledWith(expect.stringContaining("longer than 40 characters"));
    expect(pills()).toHaveLength(1);
  });
});

describe("AnchoredToaster", () => {
  it("shows a call that was made before it was there", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Copy />);
    press();
    press();
    await passTime(2100);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no <AnchoredToaster />"));
    rerender(
      <>
        <Copy />
        <AnchoredToaster />
      </>,
    );
    expect(pills()).toHaveLength(1);
  });

  it("shows each toast once when it is rendered twice, and goes on when the first one leaves", () => {
    const page = (first: boolean) => (
      <>
        <Copy />
        {first && <AnchoredToaster key="first" />}
        <AnchoredToaster key="second" />
      </>
    );
    const { rerender } = render(page(true));
    press();
    expect(pills()).toHaveLength(1);
    rerender(page(false));
    press();
    expect(pills()).toHaveLength(1);
  });

  it("shows three at once, the newest", () => {
    const names = ["one", "two", "three", "four"];
    render(
      <>
        {names.map((name) => (
          <Copy key={name} name={name} message={name} />
        ))}
        <AnchoredToaster />
      </>,
    );
    for (const name of names) press(name);
    const shown = pills().filter((one) => !one.hasAttribute("data-limited"));
    expect(shown.map((one) => one.textContent)).toEqual(["four", "three", "two"]);
  });

  it("takes no room in the Toaster", () => {
    render(
      <>
        <Copy />
        <Toaster limit={1} />
        <AnchoredToaster />
      </>,
    );
    act(() => {
      toast("Saved");
    });
    press();
    expect(document.querySelector("[data-slot=toast]")).not.toHaveAttribute("data-limited");
    expect(pill()).not.toHaveAttribute("data-limited");
    act(() => toast.dismiss());
  });

  it("puts the toasts into its container", () => {
    const box = document.createElement("div");
    document.body.append(box);
    render(
      <>
        <Copy />
        <AnchoredToaster container={box} />
      </>,
    );
    press();
    expect(box).toContainElement(pill());
    box.remove();
  });

  it("says each press once, and an error at once", async () => {
    render(
      <>
        <Copy />
        <Copy name="Fail" message="Not copied" options={{ tone: "error" }} />
        <AnchoredToaster />
      </>,
    );
    const status = screen.getByRole("status");
    const alert = screen.getByRole("alert");
    const said: string[] = [];
    const observer = new MutationObserver(() => {
      if (status.textContent) said.push(status.textContent);
    });
    observer.observe(status, { childList: true, characterData: true, subtree: true });
    press();
    await passTime(1000);
    press();
    await passTime(1000);
    expect(said).toEqual(["Copied", "Copied"]);
    press("Fail");
    await passTime(0);
    expect(alert).toHaveTextContent("Not copied");
    observer.disconnect();
  });

  it("is no landmark and no Tab stop, and only its live region is read", async () => {
    const { container } = render(
      <>
        <Copy options={{ tone: "success" }} />
        <AnchoredToaster />
      </>,
    );
    press();
    expect(pill()).toHaveAttribute("aria-hidden", "true");
    expect(pill()).not.toHaveAttribute("tabindex");
    expect(pill()).not.toHaveAttribute("role");
    expect(screen.queryByRole("region")).toBeNull();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it("is still heard while a modal dialog hides the page", async () => {
    render(
      <>
        <AnchoredToaster />
        <Dialog open>
          <DialogContent>
            <DialogTitle>Share</DialogTitle>
            <Copy />
          </DialogContent>
        </Dialog>
      </>,
    );
    await passTime(50);
    expect(
      document.querySelector("[data-slot=anchored-toaster]")?.closest("[aria-hidden=true]"),
    ).toBeNull();
  });

  it("marks an open tooltip on the same button, which gives way, for as long as it shows", async () => {
    render(
      <>
        <WithTooltip />
        <AnchoredToaster />
      </>,
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.tab();
    await user.keyboard("{Enter}");
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-glowyx-anchored-toast");
    await passTime(2000);
    await waitFor(() => expect(button).not.toHaveAttribute("data-glowyx-anchored-toast"));
  });

  it("draws nothing on the server", () => {
    expect(renderToString(<AnchoredToaster />)).toBe("");
  });
});
