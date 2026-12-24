import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useRef } from "react";
import { createPortal } from "react-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "../components/ui/popover.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select.js";
import { type UseFocusWithinOptions, useFocusWithin } from "./use-focus-within.js";

const onEnter = vi.fn();
const onLeave = vi.fn();

afterEach(() => {
  onEnter.mockReset();
  onLeave.mockReset();
});

function Group({
  children,
  drawn = true,
  ...options
}: UseFocusWithinOptions & { children?: ReactNode; drawn?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const within = useFocusWithin(ref, { onEnter, onLeave, ...options });
  return (
    <>
      {drawn && (
        <div ref={ref}>
          <input aria-label="Day" />
          <label>
            Month <input />
          </label>
          {children}
        </div>
      )}
      <button type="button">Save</button>
      <output>{within ? "in" : "out"}</output>
    </>
  );
}

const draw = (ui: ReactNode = <Group />) => render(ui, { wrapper: StrictMode });
const state = () => screen.getByRole("status").textContent;
const field = (name: string) => screen.getByRole("textbox", { name });
const save = () => screen.getByRole("button", { name: "Save" });
/** Longer than the hook waits. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 80)));

describe("useFocusWithin", () => {
  it("bears an area that isn't in the page while something else has the focus", () => {
    const other = document.body.appendChild(document.createElement("button"));
    other.focus();
    const container = document.createElement("div");
    render(
      <Group>
        <button type="button" aria-controls="nowhere">
          More
        </button>
      </Group>,
      { container },
    );
    other.remove();
    expect(container.querySelector("output")).toHaveTextContent("out");
  });

  it("doesn't take a step inside for leaving", async () => {
    const user = userEvent.setup();
    draw();
    expect(state()).toBe("out");
    await user.tab();
    expect(state()).toBe("in");
    await user.tab();
    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onLeave).not.toHaveBeenCalled();
    await user.tab();
    expect(save()).toHaveFocus();
    expect(state()).toBe("out");
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onLeave.mock.calls[0]?.[0]).toBeInstanceOf(FocusEvent);
  });

  it("notices when the focus goes nowhere, but waits for the click on a label", async () => {
    draw();
    act(() => field("Day").focus());
    // A press on a label: the focus is nowhere until the click.
    fireEvent.pointerDown(screen.getByText("Month"));
    act(() => field("Day").blur());
    await settle();
    expect(state()).toBe("in");
    fireEvent.pointerUp(screen.getByText("Month"));
    act(() => field("Month").focus());
    await settle();
    expect(onLeave).not.toHaveBeenCalled();
    act(() => field("Month").blur());
    await waitFor(() => expect(state()).toBe("out"));
    expect(onLeave.mock.calls[0]?.[0]).toBeInstanceOf(FocusEvent);
  });

  it("doesn't take another window for leaving", async () => {
    draw();
    act(() => field("Day").focus());
    // The browser keeps the place, and says that the focus is gone.
    fireEvent.focusOut(field("Day"));
    fireEvent.blur(window);
    await settle();
    expect(state()).toBe("in");
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("notices when the focused element is taken away, or everything", async () => {
    const { rerender } = draw(
      <Group>
        <button type="button">Remove</button>
      </Group>,
    );
    act(() => screen.getByRole("button", { name: "Remove" }).focus());
    rerender(<Group />);
    await waitFor(() => expect(state()).toBe("out"));
    expect(onLeave.mock.calls).toEqual([[null]]);

    act(() => field("Day").focus());
    rerender(<Group drawn={false} />);
    expect(state()).toBe("out");
    expect(onLeave.mock.calls).toEqual([[null], [null]]);
  });

  it("counts the list of a Select inside, also in a Popover", async () => {
    const user = userEvent.setup();
    draw(
      <Group>
        <Popover>
          <PopoverTrigger>More</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>More</PopoverTitle>
            <Select items={{ a: "Gregorian", b: "Julian" }}>
              <SelectTrigger aria-label="Calendar">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">Gregorian</SelectItem>
                <SelectItem value="b">Julian</SelectItem>
              </SelectContent>
            </Select>
          </PopoverContent>
        </Popover>
      </Group>,
    );
    await user.click(screen.getByRole("button", { name: "More" }));
    await user.click(await screen.findByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Julian" }));
    await settle();
    expect(state()).toBe("in");
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("counts a popup outside that nothing inside calls its own", () => {
    draw(<Group>{createPortal(<button type="button">Elsewhere</button>, document.body)}</Group>);
    act(() => field("Day").focus());
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());
    expect(state()).toBe("out");
  });

  it("begins as true if the focus is inside already, and calls nothing", () => {
    draw(
      <Group>
        {/* biome-ignore lint/a11y/noAutofocus: that is what is tested. */}
        <input aria-label="Year" autoFocus />
      </Group>,
    );
    expect(state()).toBe("in");
    expect(onEnter).not.toHaveBeenCalled();
  });

  it("follows enabled, and calls nothing when it is switched off or unmounted", () => {
    const { rerender, unmount } = draw();
    act(() => field("Day").focus());
    rerender(<Group enabled={false} />);
    expect(state()).toBe("out");
    rerender(<Group />);
    expect(state()).toBe("in");
    unmount();
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("looks through shadow roots", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const { getByLabelText, getByText } = render(<Group />, {
      container: shadow.appendChild(document.createElement("div")),
    });
    act(() => getByLabelText("Day").focus());
    expect(getByText("in")).toBeInTheDocument();
    act(() => getByText("Save").focus());
    expect(getByText("out")).toBeInTheDocument();
    host.remove();
  });
});
