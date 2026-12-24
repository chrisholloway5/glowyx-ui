import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as pictures from "../../lib/signature-picture.js";
import { Button } from "./button.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  type Signature,
  SignaturePad,
  SignaturePadActions,
  SignaturePadCanvas,
  type SignaturePadHandle,
  SignaturePadModes,
  type SignaturePadProps,
} from "./signature-pad.js";

let width = 400;

beforeEach(() => {
  width = 400;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, 0, width, 180),
  );
});
afterEach(() => vi.restoreAllMocks());

const paper = () => screen.getByRole("img");
const button = (name: string) => screen.getByRole("button", { name });
const ink = () => paper().querySelector("path")?.getAttribute("d") ?? "";
const live = () => paper().querySelectorAll("path")[1]?.getAttribute("d") ?? "";
type Kind = { id?: number; type?: string; time?: number };
const at = (x: number, y: number, { id = 1, type = "mouse" }: Kind = {}) => ({
  ...{ clientX: x, clientY: y, pointerId: id, pointerType: type, button: 0, buttons: 1 },
  pressure: 0.5,
});
/** One stroke through these places. */
const stroke = (places: [number, number][], kind?: Kind) => {
  const [first, ...rest] = places as [[number, number], ...[number, number][]];
  fireEvent.pointerDown(paper(), at(...first, kind));
  for (const place of rest) fireEvent.pointerMove(paper(), at(...place, kind));
  fireEvent.pointerUp(paper(), at(...(places.at(-1) as [number, number]), kind));
};
const sign = () =>
  stroke([
    [50, 100],
    [80, 60],
    [120, 110],
  ]);
const drawn: Signature = { type: "draw", svg: '<svg xmlns="http://www.w3.org/2000/svg"/>' };
const setup = async (props: SignaturePadProps = {}) => {
  const onValueChange = vi.fn<(value: Signature | null) => void>();
  const view = render(<SignaturePad onValueChange={onValueChange} {...props} />);
  await act(async () => {});
  return { onValueChange, value: () => onValueChange.mock.lastCall?.[0], ...view };
};

const Owner = () => {
  const [value, setValue] = useState<Signature | null>(null);
  return (
    <>
      {/* As it comes back from a store: equal, and not the same. */}
      <SignaturePad value={value && { ...value }} onValueChange={setValue} />
      <button type="button" onClick={() => setValue(null)}>
        Anew
      </button>
    </>
  );
};

const Contract = ({
  children,
  onSend,
}: {
  children?: ReactNode;
  onSend: (data: FormData) => void;
}) => (
  <Form
    onSubmit={(event) => {
      event.preventDefault();
      onSend(new FormData(event.currentTarget));
    }}
  >
    <Field name="signature">
      <FieldLabel>Signature of the tenant</FieldLabel>
      {children ?? <SignaturePad required typedName="signer" />}
      <FieldError>Please sign.</FieldError>
    </Field>
    <Button type="submit">Send</Button>
    <Button type="reset">Reset</Button>
  </Form>
);

describe("drawing", () => {
  it("gives a picture after each stroke, and takes them back one by one", async () => {
    const { value } = await setup();
    expect(paper()).toHaveAccessibleName("Signature, empty");
    expect(screen.getByText("Sign here")).toBeVisible();
    sign();
    const first = value();
    expect(first).toMatchObject({ type: "draw", svg: expect.stringContaining("<path") });
    expect(paper()).toHaveAccessibleName("Signature, signed");
    expect(screen.queryByText("Sign here")).toBeNull();
    sign();
    expect(value()?.svg).not.toBe(first?.svg);
    await userEvent.click(button("Undo last stroke"));
    expect(value()?.svg).toBe(first?.svg);
    await userEvent.click(button("Clear"));
    expect(value()).toBeNull();
    expect(ink()).toBe("");
    // It keeps the focus, though there is nothing left to clear.
    expect(button("Clear")).toHaveFocus();
    expect(button("Clear")).toHaveAttribute("aria-disabled", "true");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Signature cleared"));
  });

  it("shows a dot, but doesn't take it for a signature", async () => {
    const { onValueChange } = await setup();
    stroke([[50, 100]]);
    stroke([
      [60, 100],
      [70, 100],
    ]);
    expect(ink()).not.toBe("");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(button("Undo last stroke"));
    await userEvent.click(button("Undo last stroke"));
    expect(ink()).toBe("");
  });

  it("goes on with a new line where the pen comes back, and doesn't draw along the edge", async () => {
    await setup();
    fireEvent.pointerDown(paper(), at(300, 100));
    for (const x of [350, 450, 900, 380, 340]) fireEvent.pointerMove(paper(), at(x, 90));
    expect(live().match(/M/g)).toHaveLength(2);
    fireEvent.pointerUp(paper(), at(340, 90));
    expect(live()).toBe("");
    expect(ink().match(/M/g)).toHaveLength(2);
    await userEvent.click(button("Undo last stroke"));
    expect(ink()).toBe("");
  });

  it("follows the pen and not the palm beside it", async () => {
    await setup();
    // The palm is there first.
    fireEvent.pointerDown(paper(), at(200, 170, { id: 7, type: "touch" }));
    fireEvent.pointerDown(paper(), at(50, 100, { id: 8, type: "pen" }));
    fireEvent.pointerMove(paper(), at(210, 170, { id: 7, type: "touch" }));
    fireEvent.pointerMove(paper(), at(90, 100, { id: 8, type: "pen" }));
    fireEvent.pointerUp(paper(), at(90, 100, { id: 8, type: "pen" }));
    fireEvent.pointerDown(paper(), at(200, 170, { id: 9, type: "touch" }));
    fireEvent.pointerUp(paper(), at(200, 170, { id: 9, type: "touch" }));
    expect(ink().match(/M/g)).toHaveLength(1);
    expect(ink()).toMatch(/^M50 /);
  });

  it("keeps the picture as it is when the pad gets narrower, and shrinks what is on the screen", async () => {
    const sizes: (() => void)[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(report: ResizeObserverCallback) {
          sizes.push(() => {
            const size = [{ inlineSize: width, blockSize: 180 }];
            const target = document.querySelector("svg[role=img]") as Element;
            const entry = { target, borderBoxSize: size, contentBoxSize: size };
            report([entry as unknown as ResizeObserverEntry], this as never);
          });
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const { value, onValueChange } = await setup();
    const resize = () =>
      act(async () => {
        for (const run of sizes) run();
      });
    await resize();
    stroke([
      [200, 100],
      [390, 60],
    ]);
    const svg = value()?.svg;
    const before = ink();
    expect(paper()).toHaveAttribute("viewBox", expect.stringMatching(/ 400 180$/));
    width = 195;
    await resize();
    expect(ink()).toBe(before);
    expect(paper()).toHaveAttribute("viewBox", expect.stringMatching(/ 390 360$/));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // What is added now lies in the same measure.
    stroke([
      [0, 100],
      [190, 100],
    ]);
    expect(paper()).toHaveAttribute("viewBox", expect.stringMatching(/ 390 360$/));
    expect(value()?.svg).not.toBe(svg);
    vi.unstubAllGlobals();
  });

  it("can be drawn on again after it was locked in the middle of a stroke", async () => {
    const { rerender, onValueChange, value } = await setup();
    const finger = (id: number) => ({ id, type: "touch" });
    fireEvent.pointerDown(paper(), at(50, 100, finger(1)));
    fireEvent.pointerMove(paper(), at(120, 60, finger(1)));
    rerender(<SignaturePad disabled onValueChange={onValueChange} />);
    expect(live()).toBe("");
    fireEvent.pointerUp(paper(), at(120, 60, finger(1)));
    rerender(<SignaturePad onValueChange={onValueChange} />);
    expect(screen.getByText("Sign here")).toBeVisible();
    stroke(
      [
        [50, 100],
        [120, 60],
      ],
      finger(2),
    );
    expect(value()?.type).toBe("draw");
  });

  it("gives the picture anew when the pen gets another colour, in the other mode too", async () => {
    const { rerender, onValueChange, value } = await setup({ penColor: "#111111" });
    const recolour = (penColor: string) =>
      rerender(<SignaturePad penColor={penColor} onValueChange={onValueChange} />);
    sign();
    recolour("#1d4ed8");
    expect(value()?.svg).toContain("#1d4ed8");
    await userEvent.click(screen.getByRole("radio", { name: "Type" }));
    await userEvent.type(screen.getByRole("textbox"), "Ada");
    recolour("#166534");
    expect(value()).toMatchObject({ name: "Ada", svg: expect.stringContaining("#166534") });
    await userEvent.click(screen.getByRole("radio", { name: "Draw" }));
    expect(value()).toMatchObject({ type: "draw", svg: expect.stringContaining("#166534") });
  });
});

describe("typing", () => {
  it("gives the name and its picture, and nothing for spaces", async () => {
    const { value } = await setup();
    await userEvent.click(screen.getByRole("radio", { name: "Type" }));
    const input = screen.getByRole("textbox", { name: "Your name as your signature" });
    await userEvent.type(input, "Ada ");
    expect(value()).toMatchObject({ type: "type", name: "Ada", svg: expect.any(String) });
    expect(input).toHaveValue("Ada ");
    await userEvent.clear(input);
    expect(value()).toBeNull();
  });

  it("changes the handwriting when there are several", async () => {
    const { value } = await setup({ modes: ["type"], typedFonts: ["Caveat", "Kalam"] });
    expect(screen.queryByRole("radio")).toBeNull();
    await userEvent.type(screen.getByRole("textbox"), "Ada");
    expect(value()?.svg).toContain("Caveat");
    await userEvent.click(button("Another handwriting"));
    expect(value()?.svg).toContain("Kalam");
  });

  it("paints the name again once its font is here, unless the pad has gone", async () => {
    const arrived: (() => void)[] = [];
    const load = () => new Promise<void>((resolve) => arrived.push(resolve));
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { check: () => false, load },
    });
    const picture = vi.spyOn(pictures, "writtenPicture");
    const { unmount } = await setup({ modes: ["type"] });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Ada" } });
    expect(picture).toHaveBeenCalledTimes(1);
    await act(async () => arrived[0]?.());
    expect(picture).toHaveBeenCalledTimes(2);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Ada H" } });
    unmount();
    await act(async () => arrived[1]?.());
    expect(picture).toHaveBeenCalledTimes(3);
    Reflect.deleteProperty(document, "fonts");
  });

  it("keeps what is in the other mode, and gives what one sees", async () => {
    const { value } = await setup();
    sign();
    const picture = value()?.svg;
    await userEvent.click(screen.getByRole("radio", { name: "Type" }));
    expect(value()).toBeNull();
    await userEvent.type(screen.getByRole("textbox"), "Ada");
    await userEvent.click(screen.getByRole("radio", { name: "Draw" }));
    expect(value()).toMatchObject({ type: "draw", svg: picture });
    expect(ink()).not.toBe("");
  });
});

describe("a picture from a file", () => {
  it("says when a file can't be read, and stays open for another", async () => {
    const { onValueChange, container } = await setup({ modes: ["draw", "upload"] });
    await userEvent.click(screen.getByRole("radio", { name: "Upload" }));
    const file = container.querySelector("input[type=file]") as HTMLInputElement;
    await userEvent.upload(file, new File(["no picture"], "a.png", { type: "image/png" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("can't be read");
    expect(button("Choose a picture")).not.toHaveAttribute("aria-busy");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("a picture that takes its time", () => {
  let finish = (_: string | null) => {};
  const choose = async (props?: SignaturePadProps) => {
    vi.spyOn(pictures, "photoPicture").mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const view = await setup({ modes: ["upload", "draw"], ...props });
    const file = view.container.querySelector("input[type=file]") as HTMLInputElement;
    await userEvent.click(button("Choose a picture"));
    await userEvent.upload(file, new File(["a"], "a.png", { type: "image/png" }));
    expect(button("Choose a picture")).toHaveAttribute("aria-busy", "true");
    return view;
  };

  it("keeps the focus in the pad when its button goes, and when it is cleared", async () => {
    const { value } = await choose();
    await act(async () => finish(drawn.svg));
    expect(value()).toMatchObject({ type: "upload" });
    expect(screen.getByRole("group")).toHaveFocus();
    await userEvent.click(button("Clear"));
    expect(screen.getByRole("group")).toHaveFocus();
  });

  it("doesn't sign for somebody who has gone on to draw", async () => {
    const { onValueChange } = await choose();
    await userEvent.click(screen.getByRole("radio", { name: "Draw" }));
    await act(async () => finish(drawn.svg));
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("radio", { name: "Upload" }));
    expect(button("Choose a picture")).not.toHaveAttribute("aria-busy");
  });

  it("is dropped by a reset, and when the pad has gone", async () => {
    const onValueChange = vi.fn();
    vi.spyOn(pictures, "photoPicture").mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const { container, unmount } = render(
      <form>
        <SignaturePad modes={["upload"]} onValueChange={onValueChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    const file = container.querySelector("input[type=file]") as HTMLInputElement;
    const image = new File(["a"], "a.png", { type: "image/png" });
    await userEvent.upload(file, image);
    await userEvent.click(button("Reset"));
    await waitFor(() => expect(button("Choose a picture")).not.toHaveAttribute("aria-busy"));
    await act(async () => finish(drawn.svg));
    await userEvent.upload(file, image);
    unmount();
    await act(async () => finish(drawn.svg));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("the value", () => {
  it("is only shown when it has an owner who listens to nothing", async () => {
    const { rerender } = render(<SignaturePad value={null} />);
    await act(async () => {});
    sign();
    expect(ink()).toBe("");
    rerender(<SignaturePad value={drawn} />);
    expect(paper().localName).toBe("span");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("goes to a way to sign that is still offered when the modes change", async () => {
    const { rerender } = await setup();
    await userEvent.click(screen.getByRole("radio", { name: "Type" }));
    rerender(<SignaturePad modes={["draw"]} />);
    expect(paper()).toHaveAccessibleName("Signature, empty");
  });

  it("shows a given signature as a picture that has to be cleared first", async () => {
    const { value } = await setup({ defaultValue: { ...drawn, name: "Ada" } });
    expect(paper()).toHaveAccessibleName("Signature of Ada");
    expect(paper().localName).toBe("span");
    expect(document.querySelector("svg[role=img]")).toBeNull();
    await userEvent.click(button("Clear"));
    expect(value()).toBeNull();
    sign();
    expect(value()?.type).toBe("draw");
  });

  it("can be controlled, and lets the owner clear it", async () => {
    render(<Owner />);
    await act(async () => {});
    sign();
    expect(paper().localName).toBe("svg");
    expect(ink()).not.toBe("");
    await userEvent.click(button("Anew"));
    expect(ink()).toBe("");
  });

  it("gives buttons of one's own what they need", async () => {
    const actionsRef = createRef<SignaturePadHandle>();
    const { value } = await setup({ actionsRef });
    expect(await actionsRef.current?.toBlob()).toBeNull();
    sign();
    const file = await actionsRef.current?.toBlob("image/svg+xml");
    expect(file?.type).toBe("image/svg+xml");
    act(() => actionsRef.current?.undo());
    expect(value()).toBeNull();
  });
});

describe("in a form", () => {
  it("insists on a signature, and a typed name is one", async () => {
    const onSend = vi.fn<(data: FormData) => void>();
    render(<Contract onSend={onSend} />);
    const group = screen.getByRole("group", { name: "Signature of the tenant" });
    stroke([[50, 100]]);
    await userEvent.click(button("Send"));
    expect(onSend).not.toHaveBeenCalled();
    expect(group).toHaveAttribute("data-invalid");
    expect(group).toHaveAccessibleDescription("Please sign.");
    await waitFor(() => expect(group).toHaveFocus());
    expect(ink()).not.toBe("");

    await userEvent.click(screen.getByRole("radio", { name: "Type" }));
    await userEvent.type(screen.getByRole("textbox"), "Ada");
    await userEvent.click(button("Send"));
    const data = onSend.mock.lastCall?.[0];
    // The way it was signed isn't sent as an answer.
    expect([...(data?.keys() ?? [])].sort()).toEqual(["signature", "signer"]);
    expect(data?.get("signature")).toMatch(/^data:image\/svg\+xml,/);
    expect(data?.get("signer")).toBe("Ada");
  });

  it("is empty again after a reset, a dot too", async () => {
    render(<Contract onSend={() => {}} />);
    stroke([[50, 100]]);
    expect(ink()).not.toBe("");
    await userEvent.click(button("Reset"));
    await waitFor(() => expect(ink()).toBe(""));
    sign();
    await userEvent.click(button("Reset"));
    await waitFor(() => expect(ink()).toBe(""));
  });

  it("lets nobody sign while it is disabled or read-only", async () => {
    const { rerender, onValueChange } = await setup({ disabled: true });
    sign();
    expect(button("Clear")).toBeDisabled();
    rerender(<SignaturePad readOnly onValueChange={onValueChange} />);
    sign();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    rerender(
      <fieldset disabled>
        <SignaturePad onValueChange={onValueChange} />
      </fieldset>,
    );
    sign();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

it("lets its parts stand elsewhere", async () => {
  const onValueChange = vi.fn();
  await act(async () => {
    render(
      <SignaturePad onValueChange={onValueChange}>
        <SignaturePadCanvas>{null}</SignaturePadCanvas>
        <SignaturePadActions data-testid="actions" />
        <SignaturePadModes />
      </SignaturePad>,
    );
  });
  expect(paper().parentElement?.querySelector("button")).toBeNull();
  sign();
  expect(onValueChange).toHaveBeenCalledOnce();
  await userEvent.click(button("Clear"));
  expect(onValueChange).toHaveBeenLastCalledWith(null);
});
